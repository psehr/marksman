import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import type { Server } from "node:http";
import { after, before, beforeEach, mock, test } from "node:test";
import { bountyListResponseSchema, bountySearchQuerySchema, type Bounty, type BountyBeatmapMetadata } from "@marksman/contracts";
import { bounties, bountyBookmarks, bountyBeatmaps, sessions, users } from "../src/db/schema";
import { createTestDatabase } from "./fixtures/test-database";
import { metadata, qualifyingBounty } from "./fixtures/completion";

// Configure the isolated database before importing the application/pool.
Object.assign(process.env, {
  NODE_ENV: "test",
  ALLOWED_OSU_USER_IDS: "42,43,7",
  PORT: "3001",
  DATABASE_URL:
    "postgresql://marksman_test:marksman_test@127.0.0.1:5433/marksman_test?application_name=marksman_bookmarked_tests&options=-c%20statement_timeout%3D10000",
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
async function list(query: Record<string, string> = {}, cookie?: string) {
  const response = await httpFetch(`${baseUrl}/bounties?${new URLSearchParams(query)}`, {
    headers: { cookie: cookie ?? await cookieFor(alice.id) },
  });
  assert.equal(response.status, 200);
  return bountyListResponseSchema.parse(await response.json());
}
async function expectIds(query: Record<string, string>, ids: string[], cookie?: string) {
  const result = await list(query, cookie);
  assert.deepEqual(result.items.map(item => item.id).sort(), [...ids].sort());
  assert.equal(result.total, ids.length);
}

test("query defaults, CSV selections, duplicates and NM precedence", () => {
  const defaults = bountySearchQuerySchema.parse({});
  assert.deepEqual([defaults.tiers, defaults.goals, defaults.mods], [[], [], []]);
  const parsed = bountySearchQuerySchema.parse({ tiers: "Normal,Hard", goals: "full_combo,pass", mods: "HD,HD,HR", page: "2" });
  assert.deepEqual(parsed.mods, ["HD", "HR"]);
  assert.equal(parsed.page, 2);
  assert.deepEqual(bountySearchQuerySchema.parse({ mods: "HD,NM" }).mods, ["NM"]);
});

test("huntable parses explicit booleans and rejects malformed HTTP values", async () => {
  assert.equal(bountySearchQuerySchema.parse({}).huntable, undefined);
  for (const [input, expected] of [["true", true], ["false", false], [true, true], [false, false]] as const) {
    assert.equal(bountySearchQuerySchema.parse({ huntable: input }).huntable, expected);
  }
  for (const value of ["", "1", "0", "yes"]) {
    const response = await httpFetch(`${baseUrl}/bounties?huntable=${value}`, {
      headers: { cookie: await cookieFor(alice.id) },
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "INVALID_BOUNTY_LIST_QUERY");
  }
});

test("huntable excludes owned and closed bounties, retains ongoing hunts and combines with filters", async () => {
  const { bountyHunts } = require("../src/db/schema") as typeof import("../src/db/schema");
  const hunted = await seed();
  const second = await seed();
  const third = await seed();
  const own = await seed({ creatorOsuUserId: alice.osuUserId });
  await seed({ status: "completed", completedByOsuUserId: bob.osuUserId });
  await seed({ status: "cancelled" });
  await seed({ status: "draft" });
  await db.insert(bountyHunts).values([hunted, second, third].map(bounty => ({
    bountyId: bounty.id, userId: alice.id, status: "ongoing" as const,
    startedAt: new Date("2026-01-01T00:00:00Z"),
  })));
  await expectIds({ huntable: "true" }, [hunted.id, second.id, third.id]);
  await expectIds({ huntable: "false" }, [hunted.id, second.id, third.id, own.id]);
  await expectIds({ huntable: "true", relationship: "hunting" }, [hunted.id, second.id, third.id]);
  await expectIds({ huntable: "true", relationship: "created" }, []);
  await expectIds({ huntable: "true", status: "completed" }, []);
  await expectIds({ huntable: "true", status: "cancelled" }, []);
  await expectIds({ huntable: "true", creatorId: creator.id, tiers: "Normal" }, [hunted.id, second.id, third.id]);
  await expectIds({ huntable: "true" }, [hunted.id, second.id, third.id, own.id], await cookieFor(bob.id));
  const { listBounties } = require("../src/db/bounties") as typeof import("../src/db/bounties");
  const anonymous = await listBounties(bountySearchQuerySchema.parse({ huntable: "true" }));
  assert.equal(anonymous.total, 0);
  assert.deepEqual(anonymous.items, []);
});

test("huntable applies before counting and pagination", async () => {
  const expected = [];
  for (let i = 0; i < 25; i++) {
    expected.push(await seed({ createdAt: new Date("2026-01-01T00:00:00Z") }));
    await seed({ creatorOsuUserId: alice.osuUserId });
  }
  const pages = await Promise.all([1, 2, 3].map(page => list({ huntable: "true", page: String(page) })));
  assert.deepEqual(pages.map(page => page.total), [25, 25, 25]);
  assert.deepEqual(pages.map(page => page.items.length), [20, 5, 0]);
  assert.deepEqual(pages.flatMap(page => page.items.map(item => item.id)), expected.map(row => row.id).sort());
});

test("public default list excludes closed states and returns enriched items", async () => {
  const open = await seed();
  await seed({ status: "cancelled" });
  await seed({ status: "draft" });
  const completed = await seed({ status: "completed" });
  await expectIds({}, [open.id]);
  await expectIds({ status: "completed" }, [completed.id]);
  assert.equal((await list()).items[0].owner?.username, creator.username);
});

test("creator UUID filters each public status independently of session identity", async () => {
  const cookie = await cookieFor(alice.id);
  for (const status of ["open", "completed", "cancelled"] as const) {
    const target = await seed({ status });
    await seed({ status, creatorOsuUserId: alice.osuUserId });
    await seed({ status, creatorOsuUserId: bob.osuUserId });
    for (const viewer of [undefined, cookie]) {
      await expectIds({ creatorId: creator.id, status }, [target.id], viewer);
    }
  }
  await seed({ status: "draft" });
  assert.equal((await list({ creatorId: creator.id })).total, 1);
  await expectIds({ creatorId: randomUUID() }, []);
  // Explicit creator selection does not redefine viewer-relative relationships.
  await expectIds({ creatorId: creator.id, relationship: "created" }, [], cookie);
});

test("creator filtering applies before pagination and total counting", async () => {
  const expected = [];
  for (let i = 0; i < 25; i++) {
    expected.push(await seed({ status: "cancelled", createdAt: new Date("2026-01-01Z") }));
    await seed({ status: "cancelled", creatorOsuUserId: alice.osuUserId });
  }
  await seed({ status: "completed" });
  const query = { creatorId: creator.id, status: "cancelled" };
  const pages = await Promise.all([1, 2, 3].map(page => list({ ...query, page: String(page) })));
  assert.deepEqual(pages.map(page => page.total), [25, 25, 25]);
  assert.deepEqual(pages.map(page => page.items.length), [20, 5, 0]);
  assert.deepEqual(pages.flatMap(page => page.items.map(item => item.id)), expected.map(row => row.id).sort());
});

test("tier boundaries and disjoint tier selections", async () => {
  const rewards = [1, 99, 100, 299, 300, 999, 1000, 2999, 3000, 9999, 10000, 50000];
  const rows = [];
  for (const rewardBp of rewards) rows.push(await seed({ rewardBp }));
  for (const [index, tier] of ["Easy", "Normal", "Hard", "Lunatic", "Extra", "Phantasm"].entries()) {
    await expectIds({ tiers: tier }, rows.slice(index * 2, index * 2 + 2).map(row => row.id));
  }
  await expectIds({ tiers: "Normal,Phantasm" }, [rows[2], rows[3], rows[10], rows[11]].map(row => row.id));
});

test("goal filters support either, both and no selection", async () => {
  const fc = await seed();
  const pass = await seed({ goal: { ...qualifyingBounty().goal, type: "pass", minimumGrade: "A" } });
  await expectIds({ goals: "full_combo" }, [fc.id]);
  await expectIds({ goals: "pass" }, [pass.id]);
  await expectIds({ goals: "full_combo,pass" }, [fc.id, pass.id]);
});

test("mods filter required lists, including mixed rules; NM is exact empty", async () => {
  const requirements: Bounty["goal"]["modRequirement"][] = [
    { required: [], forbidden: [], allowOtherMods: true }, { required: [], forbidden: [], allowOtherMods: false }, { required: ["HD"], forbidden: [], allowOtherMods: false },
    { required: ["HD", "HR"], forbidden: [], allowOtherMods: false }, { required: ["HD", "HR", "DT"], forbidden: [], allowOtherMods: true },
    { required: [], forbidden: ["HD", "HR"], allowOtherMods: true },
    { required: ["HD", "HR"], forbidden: ["HT"], allowOtherMods: true },
  ];
  const rows = [];
  for (const modRequirement of requirements) rows.push(await seed({ goal: { ...qualifyingBounty().goal, modRequirement } }));
  await expectIds({ mods: "HD,HR" }, [rows[3].id, rows[4].id, rows[6].id]);
  await expectIds({ mods: "HD" }, [rows[2].id, rows[3].id, rows[4].id, rows[6].id]);
  await expectIds({ mods: "NM,HD" }, [rows[1].id]);
  await expectIds({ mods: "DT,HT" }, []);
  await expectIds({}, rows.map(row => row.id));
});

test("search covers five fields, missing metadata, and literal pattern characters", async () => {
  const row = await seed();
  const stored: BountyBeatmapMetadata = {
    url: "https://osu.ppy.sh/beatmaps/123456", version: { id: 123456, name: "UniqueDifficulty" },
    song: { title: "UniqueTitle 100% a_b c\\d", artist: "UniqueArtist" },
    creator: { id: 123, username: "UniqueMapper" }, covers: null,
    specs: { sr: 4, ar: 9, od: 8, cs: 4, hp: 5, bpm: null, length: { total: 120, drain: 110 }, maxCombo: 500 },
    stats: { status: "ranked", playcount: 10 },
  };
  await db.insert(bountyBeatmaps).values({ beatmapId: 123456, metadata: stored });
  const missing = await seed({ creatorOsuUserId: 999, goal: { ...qualifyingBounty().goal, beatmapId: 789 } });
  for (const search of ["uNiQuEtIt", "UniqueArtist", "UniqueDifficulty", "UniqueMapper", "UniqueOwner", "%", "_", "\\"]) {
    await expectIds({ search }, [row.id]);
  }
  await expectIds({ search: "not found" }, []);
  await expectIds({}, [row.id, missing.id]);
});

test("relationships use session identity and alpha gate rejects anonymous/deleted users", async () => {
  const own = await seed({ creatorOsuUserId: alice.osuUserId });
  const bookmarked = await seed();
  await db.insert(bountyBookmarks).values([
    { bountyId: bookmarked.id, userId: alice.id }, { bountyId: bookmarked.id, userId: bob.id },
    { bountyId: own.id, userId: bob.id },
  ]);
  const cookie = await cookieFor(alice.id);
  await expectIds({ relationship: "created" }, [own.id], cookie);
  await expectIds({ relationship: "bookmarked" }, [bookmarked.id], cookie);
  for (const relationship of ["created", "bookmarked"]) {
    for (const cookie of [undefined, await cookieFor(randomUUID())]) {
      const response = await httpFetch(`${baseUrl}/bounties?relationship=${relationship}`, {
        headers: cookie ? { cookie } : {},
      });
      assert.equal(response.status, 401);
    }
  }
});

test("combined filters paginate with stable ties and full count including beyond last page", async () => {
  const rows = [];
  for (let i = 0; i < 25; i++) rows.push(await seed({ createdAt: new Date("2026-01-01Z"), goal: { ...qualifyingBounty().goal, modRequirement: { required: ["HD"], forbidden: [], allowOtherMods: false } } }));
  await db.insert(bountyBookmarks).values(rows.map(row => ({ bountyId: row.id, userId: alice.id })));
  await seed({ rewardBp: 300 });
  const query = { tiers: "Normal", goals: "full_combo", mods: "HD", search: "owner", relationship: "bookmarked" };
  const cookie = await cookieFor(alice.id);
  const first = await list(query, cookie);
  const second = await list({ ...query, page: "2" }, cookie);
  const third = await list({ ...query, page: "3" }, cookie);
  assert.deepEqual([first.total, second.total, third.total], [25, 25, 25]);
  assert.deepEqual([first.items.length, second.items.length, third.items.length], [20, 5, 0]);
  assert.deepEqual([...first.items, ...second.items].map(row => row.id), rows.map(row => row.id).sort());
  assert.equal(second.page, 2);
  assert.equal(first.pageSize, 20);
});

test("date and reward sorting support both directions", async () => {
  const older = await seed({ rewardBp: 300, createdAt: new Date("2025-01-01Z") });
  const newer = await seed({ rewardBp: 100, createdAt: new Date("2026-01-01Z") });
  for (const [sort, order, expected] of [
    ["date", "asc", [older.id, newer.id]], ["date", "desc", [newer.id, older.id]],
    ["reward", "asc", [newer.id, older.id]], ["reward", "desc", [older.id, newer.id]],
  ] as const) assert.deepEqual((await list({ sort, order })).items.map(row => row.id), expected);
});

test("completed date sorting uses completion time with stable ties", async () => {
  const { listBounties } = require("../src/db/bounties") as typeof import("../src/db/bounties");
  const laterCompleted = await seed({
    status: "completed",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    completedAt: new Date("2026-03-01T00:00:00Z"),
  });
  const earlierCompleted = await seed({
    status: "completed",
    createdAt: new Date("2026-02-01T00:00:00Z"),
    completedAt: new Date("2026-02-02T00:00:00Z"),
  });
  const tied = await seed({
    status: "completed",
    createdAt: new Date("2026-01-15T00:00:00Z"),
    completedAt: earlierCompleted.completedAt,
  });
  const tiedIds = [earlierCompleted.id, tied.id].sort();

  for (const [order, expected] of [
    ["asc", [...tiedIds, laterCompleted.id]],
    ["desc", [laterCompleted.id, ...tiedIds]],
  ] as const) {
    const result = await listBounties(bountySearchQuerySchema.parse({
      status: "completed", sort: "date", order,
    }));
    assert.deepEqual(result.items.map(row => row.id), expected);
  }
});

test("hunting relationship includes only the current user's ongoing hunts", async () => {
  const { listBounties } = require("../src/db/bounties") as typeof import("../src/db/bounties");
  const { bountyHunts } = require("../src/db/schema") as typeof import("../src/db/schema");
  const active = await seed();
  const other = await seed();
  const stopped = await seed();
  const closed = await seed();
  await seed();
  const startedAt = new Date("2026-01-01T00:00:00Z");
  const endedAt = new Date("2026-01-02T00:00:00Z");
  await db.insert(bountyHunts).values([
    { bountyId: active.id, userId: alice.id, status: "ongoing", startedAt },
    { bountyId: active.id, userId: bob.id, status: "ongoing", startedAt },
    { bountyId: other.id, userId: bob.id, status: "ongoing", startedAt },
    { bountyId: stopped.id, userId: alice.id, status: "stopped", startedAt, endedAt },
    { bountyId: closed.id, userId: alice.id, status: "closed", startedAt, endedAt },
  ]);
  const query = bountySearchQuerySchema.parse({ relationship: "hunting" });
  for (const [user, expected] of [[alice, [active.id]], [bob, [active.id, other.id]], [creator, []]] as const) {
    const result = await listBounties(query, { id: user.id, osuUserId: user.osuUserId, username: user.username, coverUrl: null, countryCode: null, countryName: null });
    assert.deepEqual(result.items.map(item => item.id).sort(), [...expected].sort());
    assert.equal(result.total, expected.length);
  }
  const nextPage = await listBounties({ ...query, page: 2 }, { id: alice.id, osuUserId: alice.osuUserId, username: alice.username, coverUrl: null, countryCode: null, countryName: null });
  assert.deepEqual(nextPage.items, []);
  assert.equal(nextPage.total, 1);
});

test("hunter sorting counts only ongoing hunts before pagination with stable ties", async () => {
  const { listBounties } = require("../src/db/bounties") as typeof import("../src/db/bounties");
  const { bountyHunts } = require("../src/db/schema") as typeof import("../src/db/schema");
  const emptyIds: string[] = [];
  for (let i = 0; i < 22; i++) emptyIds.push((await seed()).id);
  const popular = await seed();
  const single = await seed();
  const startedAt = new Date("2026-01-01T00:00:00Z");
  await db.insert(bountyHunts).values([
    { bountyId: popular.id, userId: alice.id, status: "ongoing", startedAt },
    { bountyId: popular.id, userId: bob.id, status: "ongoing", startedAt },
    { bountyId: single.id, userId: alice.id, status: "ongoing", startedAt },
    ...["stopped", "closed"].map(status => ({
      bountyId: emptyIds[0], userId: alice.id,
      status: status as "stopped" | "closed", startedAt,
      endedAt: new Date("2026-01-02T00:00:00Z"),
    })),
  ]);
  for (const order of ["asc", "desc"] as const) {
    const pages = await Promise.all([1, 2].map(page =>
      listBounties(bountySearchQuerySchema.parse({ sort: "hunters", order, page })),
    ));
    const expected = order === "desc"
      ? [popular.id, single.id, ...emptyIds.sort()]
      : [...emptyIds.sort(), single.id, popular.id];
    assert.deepEqual(pages.flatMap(page => page.items.map(row => row.id)), expected);
    assert.deepEqual(pages.map(page => page.total), [24, 24]);
    assert.deepEqual(pages.map(page => page.items.length), [20, 4]);
  }
  assert.equal(bountySearchQuerySchema.parse({}).sort, "date");
});

test("invalid query parameters return structured 400 responses", async () => {
  for (const query of ["winnerId=invalid", "winnerId=42", "winnerId=", "winnerId=" + randomUUID() + "&winnerId=" + randomUUID(), "creatorId=invalid", "creatorId=42", "creatorId=", "creatorId=" + randomUUID() + "&creatorId=" + randomUUID(), "page=0", "page=-1", "page=1.5", "page=abc", "status=draft", "sort=oops", "order=oops", "relationship=oops", "tiers=oops", "goals=oops", "mods=oops", "mods=HD&mods=HR"]) {
    const response = await httpFetch(`${baseUrl}/bounties?${query}`, {
      headers: { cookie: await cookieFor(alice.id) },
    });
    assert.equal(response.status, 400, query);
    assert.equal((await response.json()).code, "INVALID_BOUNTY_LIST_QUERY");
  }
});


test("winner UUID filters viewed-player wins independently of session and combines with creator", async () => {
  const won = await seed({ status: "completed", completedByOsuUserId: alice.osuUserId });
  const otherCreator = await seed({ status: "completed", completedByOsuUserId: alice.osuUserId, creatorOsuUserId: bob.osuUserId });
  await seed({ status: "completed", completedByOsuUserId: bob.osuUserId });
  await seed({ status: "completed" });
  await seed({ status: "open" });
  await seed({ status: "cancelled" });
  for (const cookie of [undefined, await cookieFor(bob.id)]) {
    await expectIds({ winnerId: alice.id, status: "completed" }, [won.id, otherCreator.id], cookie);
    await expectIds({ winnerId: alice.id, creatorId: creator.id, status: "completed" }, [won.id], cookie);
    await expectIds({ winnerId: randomUUID(), status: "completed" }, [], cookie);
    await expectIds({ winnerId: creator.id, status: "completed" }, [], cookie);
    await expectIds({ winnerId: alice.id }, [], cookie);
  }
});

test("winner filtering applies before pagination and total counting", async () => {
  const expected = [];
  for (let i = 0; i < 25; i++) {
    expected.push(await seed({ status: "completed", completedByOsuUserId: alice.osuUserId, createdAt: new Date("2026-01-01Z") }));
    await seed({ status: "completed", completedByOsuUserId: bob.osuUserId });
  }
  const pages = await Promise.all([1, 2, 3].map(page => list({ winnerId: alice.id, status: "completed", page: String(page) })));
  assert.deepEqual(pages.map(page => page.total), [25, 25, 25]);
  assert.deepEqual(pages.map(page => page.items.length), [20, 5, 0]);
  assert.deepEqual(pages.flatMap(page => page.items.map(item => item.id)), expected.map(row => row.id).sort());
});

test("list bookmark flags follow the viewer across filters and accounts", async () => {
  const aliceOnly = await seed();
  const bobOnly = await seed();
  const neither = await seed();
  await db.insert(bountyBookmarks).values([
    { bountyId: aliceOnly.id, userId: alice.id },
    { bountyId: bobOnly.id, userId: bob.id },
  ]);
  for (const [viewer, own, other] of [[alice, aliceOnly, bobOnly], [bob, bobOnly, aliceOnly]] as const) {
    const cookie = await cookieFor(viewer.id);
    const result = await list({}, cookie);
    const flags = new Map(result.items.map(item => [item.id, item.engagement.isBookmarkedByCurrentUser]));
    assert.equal(flags.get(own.id), true);
    assert.equal(flags.get(other.id), false);
    assert.equal(flags.get(neither.id), false);
    const filtered = await list({ relationship: "bookmarked" }, cookie);
    assert.deepEqual(filtered.items.map(item => item.id), [own.id]);
    assert.equal(filtered.items[0]!.engagement.isBookmarkedByCurrentUser, true);
  }
});

test("bookmark enrichment uses the viewer on hunt cards and preserves anonymous nulls", async () => {
  const { bountyHunts } = require("../src/db/schema") as typeof import("../src/db/schema");
  const { toBounty } = require("../src/db/bounties") as typeof import("../src/db/bounties");
  const { enrichBounties } = require("../src/services/bounty-enrichment") as typeof import("../src/services/bounty-enrichment");
  const { getBookmarkedBounties } = require("../src/services/bounty-bookmarks") as typeof import("../src/services/bounty-bookmarks");
  const selected = await seed();
  await db.insert(bountyBookmarks).values({ bountyId: selected.id, userId: bob.id });
  await db.insert(bountyHunts).values({ bountyId: selected.id, userId: alice.id, status: "ongoing" });
  for (const viewer of [alice, bob]) {
    const response = await httpFetch(`${baseUrl}/users/${alice.id}/hunts`, { headers: { cookie: await cookieFor(viewer.id) } });
    assert.equal(response.status, 200);
    const pairs = await response.json() as { bounty: { engagement: { isBookmarkedByCurrentUser: boolean } } }[];
    assert.equal(pairs[0]!.bounty.engagement.isBookmarkedByCurrentUser, viewer.id === bob.id);
  }
  assert.equal((await getBookmarkedBounties(bob.id))[0]!.engagement.isBookmarkedByCurrentUser, true);
  assert.equal((await enrichBounties([toBounty(selected)]))[0]!.engagement.isBookmarkedByCurrentUser, null);
  assert.deepEqual(await enrichBounties([], bob.id), []);
});


test("tag query defaults, canonicalizes names and rejects invalid query shapes", () => {
  assert.deepEqual(bountySearchQuerySchema.parse({}).tags, []);
  assert.deepEqual(bountySearchQuerySchema.parse({ tags: " streams ,MARATHON,Streams" }).tags, ["Streams", "Marathon"]);
  for (const tags of ["Unknown", "Streams,", ["Streams"], { name: "Streams" }]) {
    assert.equal(bountySearchQuerySchema.safeParse({ tags }).success, false);
  }
});

test("tag filters require all names, ignore descriptions/case and combine with other filters", async () => {
  const both = await seed({ tags: [{ name: "streams", description: "Custom description" }, { name: "Marathon", description: null }] });
  const onlyStreams = await seed({ tags: [{ name: "Streams", description: null }] });
  await seed({ tags: [{ name: "Marathon", description: null }] });
  await seed();
  await seed({ status: "completed", tags: both.tags });
  await expectIds({ tags: "Streams,Marathon" }, [both.id]);
  await expectIds({ tags: "STREAMS" }, [both.id, onlyStreams.id]);
  await expectIds({ tags: "Streams,Marathon", goals: both.goal.type }, [both.id]);
  await expectIds({ tags: "Streams,Marathon", goals: both.goal.type === "pass" ? "full_combo" : "pass" }, []);
  await expectIds({ tags: "Short" }, []);
});

test("tag filtering is applied before pagination and total counting", async () => {
  for (let i = 0; i < 21; i++) await seed({ tags: [{ name: "Marathon", description: null }] });
  for (let i = 0; i < 3; i++) await seed();
  const first = await list({ tags: "Marathon" });
  const second = await list({ tags: "Marathon", page: "2" });
  assert.equal(first.total, 21);
  assert.equal(second.total, 21);
  assert.equal(first.items.length, 20);
  assert.equal(second.items.length, 1);
  assert.equal(new Set([...first.items, ...second.items].map(row => row.id)).size, 21);
});
