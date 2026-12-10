import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import type { Server } from "node:http";
import { after, before, beforeEach, mock, test } from "node:test";
import { bounties, bountyBookmarks, bountyBeatmaps, sessions, users } from "../src/db/schema";
import { createTestDatabase } from "./fixtures/test-database";
import { qualifyingBounty } from "./fixtures/completion";
import { bountyTagListSchema } from "@marksman/contracts";

// Configure the isolated database before importing the application/pool.
Object.assign(process.env, {
  NODE_ENV: "test",
  ALLOWED_OSU_USER_IDS: "42,43,7",
  PORT: "3001",
  DATABASE_URL:
    "postgresql://marksman_test:marksman_test@127.0.0.1:5433/marksman_test?application_name=marksman_tag_edit_tests&options=-c%20statement_timeout%3D10000",
  FRONTEND_URL: "http://localhost:3000/",
  OSU_CLIENT_ID: "123",
  OSU_CLIENT_SECRET: "fixture-client-secret",
  OSU_REDIRECT_URI: "http://localhost:3001/auth/osu/callback",
  SESSION_SECRET: "fixture-session-secret-at-least-32-characters",
});
const { db } = require("../src/db") as typeof import("../src/db");
const { app } = require("../src/app") as typeof import("../src/app");
const { sessionStore } =
  require("../src/db/session-store") as typeof import("../src/db/session-store");
const testDatabase = createTestDatabase(db, true);
const httpFetch = globalThis.fetch;
let server: Server | undefined;
let baseUrl: string;
let alice: typeof users.$inferSelect;
let bob: typeof users.$inferSelect;
let creator: typeof users.$inferSelect;

before(async () => {
  await testDatabase.prepare();
  mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected upstream request"); });
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  baseUrl = `http://127.0.0.1:${address.port}`;
});
beforeEach(async () => {
  await testDatabase.clear();
  await db.delete(bountyBeatmaps);
  [alice, bob, creator] = await db.insert(users).values([
    { osuUserId: 42, username: "alice" },
    { osuUserId: 43, username: "bob" },
    { osuUserId: 7, username: "UniqueOwner" },
  ]).returning();
});
after(async () => {
  try {
    if (server)
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => (error ? reject(error) : resolve()));
        server!.closeAllConnections();
      });
    sessionStore.close();
    await testDatabase.clearIfMigrated();
    await db.delete(bountyBeatmaps);
  } finally {
    mock.restoreAll();
    await db.$client.end();
  }
});

async function cookieFor(userId: string) {
  const sid = randomUUID();
  const expire = new Date(Date.now() + 60_000);
  await db.insert(sessions).values({
    sid,
    expire,
    sess: {
      cookie: {
        originalMaxAge: 60_000,
        expires: expire.toISOString(),
        httpOnly: true,
        path: "/",
        sameSite: "lax",
      },
      userId,
    },
  });
  const signature = createHmac("sha256", process.env.SESSION_SECRET!)
    .update(sid)
    .digest("base64")
    .replace(/=+$/, "");
  return `marksman.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`;
}

async function seed(options: Partial<typeof bounties.$inferInsert> = {}) {
  const [row] = await db.insert(bounties).values({
    status: "open", rewardBp: 100, creatorOsuUserId: 7,
    goal: qualifyingBounty().goal, ...options,
  }).returning();
  return row;
}

async function edit(id: string, tags: unknown, cookie?: string, origin = "http://localhost:3000") {
  return httpFetch(`${baseUrl}/bounties/${id}/tags`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Origin: origin, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout(5000),
  });
}

test("creator can replace and clear tags on every bounty status without changing other fields", async () => {
  const cookie = await cookieFor(creator.id);
  for (const status of ["open", "completed", "cancelled"] as const) {
    const row = await seed({ status });
    const response = await edit(row.id, [{ name: " TAG4 ", description: null }], cookie);
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
    const [updated] = await db.select().from(bounties).where(eq(bounties.id, row.id));
    assert.deepEqual(updated, { ...row, tags: [{ name: "TAG4", description: null }] });
    assert.equal((await edit(row.id, [], cookie)).status, 204);
    const [cleared] = await db.select().from(bounties).where(eq(bounties.id, row.id));
    assert.deepEqual(cleared, row);
  }
});

test("non-creators and untrusted origins cannot change tags", async () => {
  const row = await seed();
  assert.equal((await edit(row.id, [], await cookieFor(alice.id))).status, 403);
  assert.equal((await edit(row.id, [], await cookieFor(creator.id), "https://untrusted.example")).status, 403);
});

test("missing bounties, malformed IDs and invalid tag bodies are rejected", async () => {
  const cookie = await cookieFor(creator.id);
  assert.equal((await edit(randomUUID(), [], cookie)).status, 404);
  assert.equal((await edit("invalid", [], cookie)).status, 400);
  const row = await seed();
  for (const tags of [null, "TAG4", [{ name: " ", description: null }], [{ name: "x".repeat(31), description: null }], Array(9).fill({ name: "TAG4", description: null })]) {
    assert.equal((await edit(row.id, tags, cookie)).status, 400);
  }
});

test("creation and editing reject duplicate tag names without changing stored data", async () => {
  const cookie = await cookieFor(creator.id);
  const row = await seed({ tags: [{ name: "Original", description: null }] });
  for (const [first, second] of [
    ["Streams", "Streams"],
    ["Streams", "sTrEaMs"],
    [" Streams ", "streams"],
    [" My custom tag ", "my CUSTOM tag "],
  ]) {
    const tags = [
      { name: first, description: "First description" },
      { name: second, description: null },
    ];
    const edited = await edit(row.id, tags, cookie);
    assert.equal(edited.status, 400);
    assert.equal((await edited.json()).code, "MALFORMED_BODY");
    const created = await httpFetch(`${baseUrl}/bounties`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", cookie },
      body: JSON.stringify({ rewardBp: 30, goal: qualifyingBounty().goal, tags }),
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(created.status, 400);
    const body = await created.json();
    assert.equal(body.code, "INVALID_CREATE_BOUNTY_INPUT");
    assert.ok(body.details.some((issue: { message: string }) => issue.message.includes("unique")));
  }
  assert.deepEqual(await db.select().from(bounties), [row]);
});

test("distinct tag names remain valid and legacy duplicate lists remain readable", async () => {
  const row = await seed();
  const tags = [{ name: " Streams ", description: null }, { name: " Custom ", description: null }];
  assert.equal((await edit(row.id, tags, await cookieFor(creator.id))).status, 204);
  const [updated] = await db.select().from(bounties).where(eq(bounties.id, row.id));
  assert.deepEqual(updated.tags, [{ name: "Streams", description: null }, { name: "Custom", description: null }]);
  assert.equal(bountyTagListSchema.safeParse([
    { name: "Streams", description: null }, { name: "streams", description: null },
  ]).success, true);
});
