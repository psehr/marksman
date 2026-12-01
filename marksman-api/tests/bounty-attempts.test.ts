import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { eq } from "drizzle-orm";
import { bountyAttemptListResponseSchema } from "@marksman/contracts";
import { bounties, bountyHunts, huntAttempts, users } from "../src/db/schema";
import { createTestDatabase } from "./fixtures/test-database";
import { BountyNotFoundError } from "../src/services/errors";

Object.assign(process.env, {
  DATABASE_URL: "postgresql://marksman_test:marksman_test@127.0.0.1:5433/marksman_test",
  PORT: "3001", FRONTEND_URL: "http://localhost:3000", OSU_CLIENT_ID: "123",
  OSU_CLIENT_SECRET: "fixture-secret", OSU_REDIRECT_URI: "http://localhost:3001/auth/osu/callback",
  SESSION_SECRET: "fixture-session-secret-at-least-32-characters",
});
const { db } = require("../src/db") as typeof import("../src/db");
const { findBountyAttempts } = require("../src/db/bounty-hunts-attempts") as typeof import("../src/db/bounty-hunts-attempts");
const { getBountyAttempts } = require("../src/services/bounty-attempts") as typeof import("../src/services/bounty-attempts");
const database = createTestDatabase(db);
const now = new Date("2026-12-01T12:00:00Z");
const goal = { type: "pass" as const, beatmapId: 123, beatmapChecksum: null,
  modRequirement: { required: [], forbidden: [], allowOtherMods: true } };
const verdict = { playerIsClaimant: true, playerIsNotOwner: true, beatmapIsCorrect: true,
  rulesetIsCorrect: true, scoreIsPassed: true, modsAreCorrect: true, scoreIsWithinHuntPeriod: true };
let bountyId: string;
let huntId: string;
let player: typeof users.$inferSelect;
let sequence: number;

before(() => database.prepare());
beforeEach(async () => {
  await database.clear();
  sequence = 0;
  [player] = await db.insert(users).values({ osuUserId: 102, username: "hunter",
    coverUrl: "https://example.com/cover.jpg", countryCode: "FR", countryName: "France",
    bpBalance: 123 }).returning();
  const [bounty] = await db.insert(bounties).values({ creatorOsuUserId: 101,
    status: "open", rewardBp: 30, goal }).returning();
  bountyId = bounty.id;
  const [hunt] = await db.insert(bountyHunts).values({ userId: player.id, bountyId,
    status: "ongoing", startedAt: new Date("2026-12-01T10:00:00Z") }).returning();
  huntId = hunt.id;
});
after(async () => {
  try { await database.clearIfMigrated(); }
  finally { await db.$client.end(); }
});

async function attempt(overrides: Partial<typeof huntAttempts.$inferInsert> = {}) {
  const scoreId = 7_598_383_773 + sequence++;
  const scoreEndedAt = overrides.scoreEndedAt ?? now;
  const [row] = await db.insert(huntAttempts).values({ huntId, scoreId, scoreEndedAt,
    discoveredAt: now, verificationStatus: "pending", verificationAttempts: 3,
    lastVerificationError: "PRIVATE_WORKER_ERROR", nextVerificationAt: now,
    ...overrides,
    scoreEvidence: { id: overrides.scoreId ?? scoreId, ended_at: scoreEndedAt.toISOString(),
      user_id: player.osuUserId, beatmap_id: 123, ruleset_id: 0, passed: true,
      accuracy: 0.99, mods: [], rank: "A", max_combo: 300, statistics: { miss: 0 } },
  }).returning();
  return row;
}

test("existing empty bounty succeeds while missing bounty throws", async () => {
  assert.deepEqual(await getBountyAttempts(bountyId, 1), {
    items: [], total: 0, page: 1, pageSize: 20,
  });
  await assert.rejects(getBountyAttempts(randomUUID(), 1), BountyNotFoundError);
});

test("returns public identity/evidence/verdicts for ongoing, stopped and closed hunts", async () => {
  const pending = await attempt();
  await db.update(bountyHunts).set({ status: "stopped", endedAt: now }).where(eq(bountyHunts.id, huntId));
  const [otherPlayer] = await db.insert(users).values({ osuUserId: 103, username: "other" }).returning();
  const [closed] = await db.insert(bountyHunts).values({ userId: otherPlayer.id, bountyId,
    status: "closed", startedAt: new Date("2026-12-01T10:00:00Z"), endedAt: now }).returning();
  const invalid = await attempt({ huntId: closed.id, verificationStatus: "invalid",
    verifiedAt: now, verificationResult: { ...verdict, modsAreCorrect: false } });
  const [ongoing] = await db.insert(bountyHunts).values({ userId: player.id, bountyId,
    status: "ongoing", startedAt: now }).returning();
  const valid = await attempt({ huntId: ongoing.id, verificationStatus: "valid",
    verifiedAt: now, verificationResult: verdict });
  const response = await getBountyAttempts(bountyId, 1);
  bountyAttemptListResponseSchema.parse(response);
  assert.equal(response.total, 3);
  const byId = new Map(response.items.map(item => [item.id, item]));
  assert.deepEqual(byId.get(pending.id), {
    id: pending.id, scoreId: pending.scoreId, scoreEndedAt: now.toISOString(),
    scoreEvidence: pending.scoreEvidence, verificationStatus: "pending",
    verificationResult: null, verifiedAt: null,
    user: { id: player.id, osuUserId: 102, username: "hunter", coverUrl: player.coverUrl,
      countryCode: "FR", countryName: "France" },
  });
  assert.deepEqual(byId.get(invalid.id)?.user, { id: otherPlayer.id, osuUserId: 103,
    username: "other", coverUrl: null, countryCode: null, countryName: null });
  assert.deepEqual(byId.get(invalid.id)?.verificationResult, invalid.verificationResult);
  assert.equal(byId.get(invalid.id)?.verificationStatus, "invalid");
  assert.equal(byId.get(valid.id)?.verificationStatus, "valid");
  assert.equal(byId.get(valid.id)?.verifiedAt, now.toISOString());
  for (const item of response.items) {
    assert.deepEqual(Object.keys(item).sort(), ["id", "scoreId", "scoreEndedAt", "scoreEvidence",
      "verificationStatus", "verificationResult", "verifiedAt", "user"].sort());
    assert.equal("bpBalance" in item.user, false);
  }
});

test("orders by played time then unique ID across page boundaries and excludes other bounties", async () => {
  const seeded = [];
  for (let i = 0; i < 23; i++) {
    // Deliberately reverse discovery order; many tied played timestamps cross the page boundary.
    seeded.push(await attempt({ id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      scoreEndedAt: new Date(now.getTime() + (i < 21 ? 0 : 1000)),
      discoveredAt: new Date(now.getTime() - i * 1000) }));
  }
  const [otherBounty] = await db.insert(bounties).values({ creatorOsuUserId: 101,
    status: "open", rewardBp: 30, goal }).returning();
  const [otherHunt] = await db.insert(bountyHunts).values({ userId: player.id,
    bountyId: otherBounty.id, status: "ongoing", startedAt: now }).returning();
  await attempt({ huntId: otherHunt.id, scoreEndedAt: new Date(now.getTime() + 5000) });
  const first = await findBountyAttempts(db, bountyId, 1);
  const second = await db.transaction(tx => findBountyAttempts(tx, bountyId, 2));
  const third = await findBountyAttempts(db, bountyId, 3);
  const expected = seeded.sort((a, b) => b.scoreEndedAt.getTime() - a.scoreEndedAt.getTime()
    || b.id.localeCompare(a.id)).map(row => row.id);
  assert.deepEqual(first.items.map(item => item.id), expected.slice(0, 20));
  assert.deepEqual(second.items.map(item => item.id), expected.slice(20));
  assert.equal(new Set([...first.items, ...second.items].map(item => item.id)).size, 23);
  for (const [index, response] of [first, second, third].entries()) {
    assert.equal(response.total, 23);
    assert.equal(response.page, index + 1);
    assert.equal(response.pageSize, 20);
    bountyAttemptListResponseSchema.parse(response);
  }
  assert.deepEqual(third.items, []);
});

test("same score under different hunts remains distinct; invalid helper pages fall back to one", async () => {
  const original = await attempt();
  await db.update(bountyHunts).set({ status: "stopped", endedAt: now }).where(eq(bountyHunts.id, huntId));
  const [restarted] = await db.insert(bountyHunts).values({ userId: player.id, bountyId,
    status: "ongoing", startedAt: now }).returning();
  const duplicate = await attempt({ huntId: restarted.id, scoreId: original.scoreId });
  const expected = [original.id, duplicate.id].sort().reverse();
  for (const page of [1, 0, -1, 1.5, NaN]) {
    const response = await findBountyAttempts(db, bountyId, page);
    assert.equal(response.page, 1);
    assert.equal(response.total, 2);
    assert.deepEqual(response.items.map(item => item.id), expected);
  }
});
