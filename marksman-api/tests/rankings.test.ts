import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { createTestDatabase } from "./fixtures/test-database";
import { qualifyingBounty } from "./fixtures/completion";
import { bounties, bountyContributions, users } from "../src/db/schema";

process.env.DATABASE_URL =
  "postgresql://marksman_test:marksman_test@127.0.0.1:5433/marksman_test?application_name=marksman_rankings_tests&options=-c%20statement_timeout%3D10000";
const { db } = require("../src/db") as typeof import("../src/db");
const { getHunterRankings, getFunderRankings } = require("../src/db/rankings") as typeof import("../src/db/rankings");
const testDatabase = createTestDatabase(db);

before(() => testDatabase.prepare());
beforeEach(() => testDatabase.clear());
after(async () => {
  try { await testDatabase.clearIfMigrated(); }
  finally { await db.$client.end(); }
});

test("empty rankings return no entries and zero count", async () => {
  assert.deepEqual(await getHunterRankings(1, 2), { entries: [], totalCount: 0 });
  assert.deepEqual(await getFunderRankings(1, 2), { entries: [], totalCount: 0 });
});

test("funders count principal paid to others, distinct bounties and competition ranks across pages", async () => {
  const players = await db.insert(users).values(
    Array.from({ length: 5 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      osuUserId: 200 + index, username: `funder-${index}`,
    })),
  ).returning();
  const base = { creatorOsuUserId: players[0].osuUserId, goal: qualifyingBounty().goal, rewardBp: 1000 };
  const maps = await db.insert(bounties).values([
    { ...base, status: "completed", completedByOsuUserId: players[4].osuUserId },
    { ...base, status: "completed", completedByOsuUserId: players[4].osuUserId },
    ...(["open", "cancelled", "draft"] as const).map(status => ({
      ...base, status, completedByOsuUserId: players[4].osuUserId,
    })),
    { ...base, status: "completed", completedByOsuUserId: null },
  ]).returning();
  await db.insert(bountyContributions).values([
    { bountyId: maps[0].id, userId: players[0].id, amountBp: 100, feeBp: 10 },
    { bountyId: maps[0].id, userId: players[0].id, amountBp: 50, feeBp: 5 },
    { bountyId: maps[1].id, userId: players[0].id, amountBp: 50, feeBp: 5 },
    { bountyId: maps[0].id, userId: players[1].id, amountBp: 100, feeBp: 10 },
    { bountyId: maps[0].id, userId: players[2].id, amountBp: 100, feeBp: 10 },
    { bountyId: maps[1].id, userId: players[3].id, amountBp: 50, feeBp: 5 },
    { bountyId: maps[0].id, userId: players[4].id, amountBp: 400, feeBp: 40 },
    ...maps.slice(2).map(map => ({
      bountyId: map.id, userId: players[3].id, amountBp: 900, feeBp: 90,
    })),
  ]);
  const first = await getFunderRankings(1, 2);
  const second = await getFunderRankings(2, 2);
  assert.equal(first.totalCount, 4);
  assert.equal(second.totalCount, 4);
  assert.deepEqual([...first.entries, ...second.entries].map(row =>
    [row.user.id, row.totalBp, row.completedCount, row.rank]), [
    [players[0].id, 200, 2, 1], [players[1].id, 100, 1, 2],
    [players[2].id, 100, 1, 2], [players[3].id, 50, 1, 4],
  ]);
  assert.deepEqual(first.entries[0].user, {
    id: players[0].id, username: players[0].username, osuUserId: players[0].osuUserId,
    coverUrl: null, countryCode: null, countryName: null,
  });
  assert.deepEqual(await getFunderRankings(3, 2), { entries: [], totalCount: 4 });
});

test("hunter totals exclude own principal and closed non-wins; ties span pages with competition ranks", async () => {
  const players = await db.insert(users).values(
    Array.from({ length: 6 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      osuUserId: 100 + index,
      username: `ranking-${index}`,
    })),
  ).returning();
  const base = { creatorOsuUserId: players[5].osuUserId, goal: qualifyingBounty().goal };
  const completed = await db.insert(bounties).values(
    [300, 100, 100, 50, 80].map((rewardBp, index) => ({
      ...base, status: "completed" as const, rewardBp,
      completedByOsuUserId: players[index].osuUserId,
    })),
  ).returning();
  await db.insert(bountyContributions).values([
    { bountyId: completed[0].id, userId: players[0].id, amountBp: 40, feeBp: 4 },
    { bountyId: completed[0].id, userId: players[0].id, amountBp: 60, feeBp: 6 },
    { bountyId: completed[0].id, userId: players[5].id, amountBp: 200, feeBp: 20 },
    { bountyId: completed[4].id, userId: players[4].id, amountBp: 80, feeBp: 8 },
  ]);
  const [selfFundedWin] = await db.insert(bounties).values({
    ...base, status: "completed", rewardBp: 60,
    completedByOsuUserId: players[0].osuUserId,
  }).returning();
  await db.insert(bountyContributions).values({
    bountyId: selfFundedWin.id, userId: players[0].id, amountBp: 60, feeBp: 6,
  });
  await db.insert(bounties).values([
    { ...base, status: "completed", rewardBp: 25, completedByOsuUserId: players[3].osuUserId },
    ...(["open", "cancelled", "draft"] as const).map(status => ({
      ...base, status, rewardBp: 900, completedByOsuUserId: players[3].osuUserId,
    })),
    { ...base, status: "completed", rewardBp: 900, completedByOsuUserId: null },
  ]);
  const first = await getHunterRankings(1, 2);
  const second = await getHunterRankings(2, 2);
  assert.equal(first.totalCount, 4);
  assert.equal(second.totalCount, 4);
  assert.deepEqual([...first.entries, ...second.entries].map(row => [row.user.id, row.rank, row.totalBp]), [
    [players[0].id, 1, 200], [players[1].id, 2, 100],
    [players[2].id, 2, 100], [players[3].id, 4, 75],
  ]);
  assert.deepEqual(
    [...first.entries, ...second.entries].map(row => row.completedCount),
    [2, 1, 1, 2],
  );
  assert.deepEqual(first.entries[0].user, {
    id: players[0].id, username: players[0].username, osuUserId: players[0].osuUserId,
    coverUrl: null, countryCode: null, countryName: null,
  });
  assert.deepEqual(await getHunterRankings(3, 2), { entries: [], totalCount: 4 });
});
