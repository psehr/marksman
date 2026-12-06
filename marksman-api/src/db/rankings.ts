import { eq, sql, gt, desc, asc, count } from "drizzle-orm";
import { db } from ".";
import { bounties, bountyContributions, users } from "./schema";
import { UserIdentity } from "@marksman/contracts";
import { alias } from "drizzle-orm/pg-core";

type RankingRow = {
  rank: number;
  user: UserIdentity;
  totalBp: number;
  completedCount: number;
};

type RankingPage = {
  entries: RankingRow[];
  totalCount: number;
};

const winner = alias(users, "winner");

export async function getHunterRankings(
  pageNumber: number,
  pageSize: number,
): Promise<RankingPage> {
  const hunterTotals = db
    .select({
      winnerId: winner.id,
      totalBp: sql`
              sum(
                ${bounties.rewardBp} - coalesce((
                  select sum(${bountyContributions.amountBp})
                  from ${bountyContributions}
                  where ${bountyContributions.bountyId} = ${bounties}.${sql.identifier("id")}
                    and ${bountyContributions.userId} = ${winner.id}
                ), 0)
              )
            `.as("total_bp"),
      completedCount: count().as("completed_count"),
    })
    .from(bounties)
    .innerJoin(winner, eq(bounties.completedByOsuUserId, winner.osuUserId))
    .where(eq(bounties.status, "completed"))
    .groupBy(winner.id)
    .as("hunter_totals");

  const rankedHunters = db
    .select({
      userId: hunterTotals.winnerId,
      totalBp: hunterTotals.totalBp,
      completedCount: hunterTotals.completedCount,
      rank: sql`
      rank() over (order by ${hunterTotals.totalBp} desc)
    `.as("rank"),
    })
    .from(hunterTotals)
    .where(gt(hunterTotals.totalBp, 0))
    .as("ranked_hunters");

  const rows = await db
    .select()
    .from(rankedHunters)
    .innerJoin(users, eq(rankedHunters.userId, users.id))
    .orderBy(desc(rankedHunters.totalBp), asc(rankedHunters.userId))
    .limit(pageSize)
    .offset((pageNumber - 1) * pageSize);

  const [totals] = await db.select({ totalCount: count() }).from(rankedHunters);

  return {
    entries: rows.map((row) => ({
      user: {
        id: row.users.id,
        username: row.users.username,
        osuUserId: row.users.osuUserId,
        coverUrl: row.users.coverUrl,
        countryCode: row.users.countryCode,
        countryName: row.users.countryName,
      },
      totalBp: Number(row.ranked_hunters.totalBp),
      completedCount: Number(row.ranked_hunters.completedCount),
      rank: Number(row.ranked_hunters.rank),
    })),
    totalCount: totals.totalCount,
  };
}
