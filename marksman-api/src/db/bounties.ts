import {
  BOUNTIES_LIST_PAGE_SIZE,
  bountyTiers,
  PROFILE_HISTORY_PAGE_SIZE,
  MAX_BOUNTY_REWARD_BP,
} from "@marksman/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  gte,
  ilike,
  inArray,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  bounties,
  bountyBeatmaps,
  bountyBookmarks,
  bountyContributions,
  bountyHunts,
  users,
} from "./schema";

const creator = alias(users, "creator");
const winner = alias(users, "winner");

import type {
  Bounty,
  BountyEvent,
  BountySearchQuery,
  CreateBountyInput,
  User,
  UserIdentity,
} from "@marksman/contracts";
import { db, type Transaction } from "./index";

export function toBounty(row: typeof bounties.$inferSelect): Bounty {
  return {
    id: row.id,
    status: row.status,
    rewardBp: row.rewardBp,
    goal: { ...row.goal, beatmapChecksum: row.goal.beatmapChecksum ?? null },
    tags: row.tags,
    creatorOsuUserId: row.creatorOsuUserId,
    completedByOsuUserId: row.completedByOsuUserId,
    completionScoreId: row.completionScoreId,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
  };
}

export async function listBounties(
  query: BountySearchQuery,
  identity?: UserIdentity,
): Promise<{
  items: Bounty[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const pageNumber =
    Number.isInteger(query.page) && query.page > 0 ? query.page : 1;
  const pageSize = BOUNTIES_LIST_PAGE_SIZE;

  const creatorFilter = query.creatorId
    ? eq(creator.id, query.creatorId)
    : undefined;

  const winnerFilter = query.winnerId
    ? eq(winner.id, query.winnerId)
    : undefined;

  const statusFilter = eq(bounties.status, query.status);
  const huntableFilter = query.huntable
    ? identity
      ? and(
          eq(bounties.status, "open"),
          ne(bounties.creatorOsuUserId, identity.osuUserId),
        )
      : sql`false`
    : undefined;

  const goalFilter = query.goals.length
    ? inArray(sql`${bounties.goal}->>'type'`, query.goals)
    : undefined;

  const tierRanges = bountyTiers.flatMap((tier, index) => {
    if (!query.tiers.includes(tier.name)) return [];

    const upperBound = bountyTiers[index - 1];

    return [
      and(
        gte(bounties.rewardBp, tier.minimumBp),
        upperBound ? lt(bounties.rewardBp, upperBound.minimumBp) : undefined,
      ),
    ];
  });
  const tierFilter = tierRanges.length ? or(...tierRanges) : undefined;

  const requiredMods = sql`${bounties.goal}->'modRequirement'->'required'`;

  const allowOtherMods = sql<boolean>`(${bounties.goal}->'modRequirement'->>'allowOtherMods')::boolean`;

  const modsFilter = !query.mods.length
    ? undefined
    : query.mods.includes("NM")
      ? and(eq(allowOtherMods, false), sql`${requiredMods} = '[]'::jsonb`)
      : sql`${requiredMods} @> ${JSON.stringify(query.mods)}::jsonb`;

  // Match every selected name, independently of stored descriptions and casing.
  const tagsFilter = query.tags.length
    ? and(...query.tags.map((name) => sql`exists (
        select 1 from jsonb_array_elements(${bounties.tags}) as tag
        where lower(tag->>'name') = lower(${name})
      )`))
    : undefined;

  const escapedSearch = query.search.replace(/[\\%_]/g, "\\$&");
  const searchPattern = `%${escapedSearch}%`;
  const searchFilter =
    query.search.length > 0
      ? or(
          ilike(
            sql<string>`${bountyBeatmaps.metadata}->'song'->>'title'`,
            searchPattern,
          ),
          ilike(
            sql<string>`${bountyBeatmaps.metadata}->'song'->>'artist'`,
            searchPattern,
          ),
          ilike(
            sql<string>`${bountyBeatmaps.metadata}->'version'->>'name'`,
            searchPattern,
          ),
          ilike(
            sql<string>`${bountyBeatmaps.metadata}->'creator'->>'username'`,
            searchPattern,
          ),
          ilike(creator.username, searchPattern),
        )
      : undefined;

  let relationshipFilter;
  if (identity) {
    switch (query.relationship) {
      case "all":
        break;
      case "bookmarked":
        relationshipFilter = exists(
          db
            .select()
            .from(bountyBookmarks)
            .where(
              and(
                eq(bountyBookmarks.bountyId, bounties.id),
                eq(bountyBookmarks.userId, identity.id),
              ),
            ),
        );
        break;
      case "created":
        relationshipFilter = eq(bounties.creatorOsuUserId, identity.osuUserId);
        break;
      case "hunting":
        relationshipFilter = exists(
          db
            .select()
            .from(bountyHunts)
            .where(
              and(
                eq(bountyHunts.bountyId, bounties.id),
                eq(bountyHunts.userId, identity.id),
                eq(bountyHunts.status, "ongoing"),
              ),
            ),
        );
        break;
    }
  }

  const filters = and(
    statusFilter,
    huntableFilter,
    searchFilter,
    relationshipFilter,
    goalFilter,
    tierFilter,
    modsFilter,
    tagsFilter,
    creatorFilter,
    winnerFilter,
  );

  const dateColumn =
    query.status === "completed" ? bounties.completedAt : bounties.createdAt;

  let sortMethod;
  switch (query.sort) {
    case "date":
      sortMethod = query.order === "asc" ? asc(dateColumn) : desc(dateColumn);
      break;

    case "reward":
      sortMethod =
        query.order === "asc"
          ? asc(bounties.rewardBp)
          : desc(bounties.rewardBp);
      break;
    case "hunters": {
      const hunterCount = sql`(
    SELECT count(*)
    FROM ${bountyHunts}
    WHERE ${bountyHunts.bountyId} = ${sql.raw('"bounties"."id"')}
      AND ${bountyHunts.status} = 'ongoing'
  )`;

      sortMethod = query.order === "asc" ? asc(hunterCount) : desc(hunterCount);
      break;
    }
  }

  const rows = await db
    .select({ ...getTableColumns(bounties) })
    .from(bounties)
    .leftJoin(
      bountyBeatmaps,
      eq(
        bountyBeatmaps.beatmapId,
        sql<number>`(${bounties.goal}->>'beatmapId')::integer`,
      ),
    )
    .leftJoin(creator, eq(bounties.creatorOsuUserId, creator.osuUserId))
    .leftJoin(winner, eq(bounties.completedByOsuUserId, winner.osuUserId))
    .where(filters)
    .orderBy(sortMethod, bounties.id)
    .limit(pageSize)
    .offset((pageNumber - 1) * pageSize);

  const [result] = await db
    .select({ total: count() })
    .from(bounties)
    .leftJoin(
      bountyBeatmaps,
      eq(
        bountyBeatmaps.beatmapId,
        sql<number>`(${bounties.goal}->>'beatmapId')::integer`,
      ),
    )
    .leftJoin(creator, eq(bounties.creatorOsuUserId, creator.osuUserId))
    .leftJoin(winner, eq(bounties.completedByOsuUserId, winner.osuUserId))
    .where(filters);

  return {
    items: rows.map(toBounty),
    total: result.total,
    page: pageNumber,
    pageSize,
  };
}

export async function findBountyById(
  connection: Transaction | typeof db,
  id: string,
): Promise<Bounty | undefined> {
  const [row] = await connection
    .select()
    .from(bounties)
    .where(eq(bounties.id, id));

  return row ? toBounty(row) : undefined;
}

export async function findBountyByIdForUpdate(
  connection: Transaction,
  id: string,
): Promise<Bounty | undefined> {
  const [row] = await connection
    .select()
    .from(bounties)
    .where(eq(bounties.id, id))
    .for("update");

  return row ? toBounty(row) : undefined;
}

export async function createBounty(
  tx: Transaction,
  input: CreateBountyInput,
  creatorOsuUserId: number,
): Promise<Bounty> {
  const [row] = await tx
    .insert(bounties)
    .values({
      status: "open",
      rewardBp: input.rewardBp,
      goal: input.goal,
      tags: input.tags,
      creatorOsuUserId,
    })
    .returning();

  return toBounty(row);
}

export async function increaseOpenBountyReward(
  tx: Transaction,
  bountyId: string,
  amountBp: number,
): Promise<Bounty | undefined> {
  const [row] = await tx
    .update(bounties)
    .set({ rewardBp: sql`${bounties.rewardBp} + ${amountBp}` })
    .where(
      and(
        eq(bounties.id, bountyId),
        eq(bounties.status, "open"),
        sql`${bounties.rewardBp} + ${amountBp} <= ${MAX_BOUNTY_REWARD_BP}`,
      ),
    )
    .returning();
  return row ? toBounty(row) : undefined;
}

export async function markOpenBountyCancelled(
  tx: Transaction,
  bountyId: string,
  requesterOsuUserId: number,
): Promise<Bounty | undefined> {
  const [row] = await tx
    .update(bounties)
    .set({ status: "cancelled", cancelledAt: new Date() })
    .where(
      and(
        eq(bounties.id, bountyId),
        eq(bounties.creatorOsuUserId, requesterOsuUserId),
        eq(bounties.status, "open"),
      ),
    )
    .returning();
  return row ? toBounty(row) : undefined;
}

export async function markOpenBountyCompleted(
  tx: Transaction,
  bountyId: string,
  osuUserId: number,
  scoreId: number,
): Promise<Bounty | undefined> {
  const [row] = await tx
    .update(bounties)
    .set({
      status: "completed",
      completedByOsuUserId: osuUserId,
      completionScoreId: scoreId,
      completedAt: new Date(),
    })
    .where(and(eq(bounties.id, bountyId), eq(bounties.status, "open")))
    .returning();
  return row ? toBounty(row) : undefined;
}

export async function getBountyEventsOfUser(
  identity: UserIdentity,
  page: number,
): Promise<BountyEvent[]> {
  const pageNumber = Number.isInteger(page) && page > 0 ? page : 1;
  const pageSize = PROFILE_HISTORY_PAGE_SIZE;

  const rows = await db
    .select({
      createdAt: bounties.createdAt,
      completedAt: bounties.completedAt,
      cancelledAt: bounties.cancelledAt,
      bountyId: bounties.id,
      creatorOsuId: bounties.creatorOsuUserId,
      winnerOsuId: bounties.completedByOsuUserId,
      status: bounties.status,
      creator: {
        id: creator.id,
        osuUserId: creator.osuUserId,
        username: creator.username,
        coverUrl: creator.coverUrl,
        countryCode: creator.countryCode,
        countryName: creator.countryName,
      },
      winner: {
        id: winner.id,
        osuUserId: winner.osuUserId,
        username: winner.username,
        coverUrl: winner.coverUrl,
        countryCode: winner.countryCode,
        countryName: winner.countryName,
      },
    })
    .from(bounties)
    .leftJoin(creator, eq(bounties.creatorOsuUserId, creator.osuUserId))
    .leftJoin(winner, eq(bounties.completedByOsuUserId, winner.osuUserId))
    .where(
      or(
        eq(bounties.creatorOsuUserId, identity.osuUserId),
        eq(bounties.completedByOsuUserId, identity.osuUserId),
      ),
    );

  const hunts = await db
    .select()
    .from(bountyHunts)
    .where(eq(bountyHunts.userId, identity.id));

  const huntEvents: BountyEvent[] = [];

  for (let index = 0; index < hunts.length; index++) {
    const hunt = hunts[index];
    huntEvents.push({
      type: "hunt_started",
      bountyId: hunt.bountyId,
      timestamp: hunt.startedAt.toISOString(),
      creator: null,
      winner: null,
    });

    if (hunt.status === "closed" || hunt.status === "stopped") {
      if (hunt.endedAt) {
        huntEvents.push({
          type: "hunt_ended",
          bountyId: hunt.bountyId,
          timestamp: hunt.endedAt.toISOString(),
          creator: null,
          winner: null,
        });
      }
    }
  }

  const events = rows
    .flatMap((row) => {
      const rowEvents: BountyEvent[] = [];

      const isCreator = row.creatorOsuId === identity.osuUserId;
      const isWinner = row.winnerOsuId === identity.osuUserId;

      // only show creation events if user is creator
      if (isCreator && row.status !== "draft") {
        rowEvents.push({
          type: "created",
          timestamp: row.createdAt.toISOString(),
          bountyId: row.bountyId,
          creator: row.creator,
          winner: null,
        });
      }

      // only show cancellations events if user is creator
      if (isCreator && row.cancelledAt) {
        rowEvents.push({
          type: "cancelled",
          timestamp: row.cancelledAt.toISOString(),
          bountyId: row.bountyId,
          creator: row.creator,
          winner: null,
        });
      }

      // show completion events for both creator/winner users
      if ((isCreator || isWinner) && row.completedAt) {
        rowEvents.push({
          type: "completed",
          timestamp: row.completedAt.toISOString(),
          bountyId: row.bountyId,
          creator: row.creator,
          winner: row.winner,
        });
      }

      return rowEvents;
    })
    .concat(huntEvents)
    .sort(
      (a, b) =>
        Date.parse(b.timestamp) - Date.parse(a.timestamp) ||
        a.bountyId.localeCompare(b.bountyId) ||
        a.type.localeCompare(b.type),
    )
    .slice((pageNumber - 1) * pageSize, (pageNumber - 1) * pageSize + pageSize);

  return events;
}

export async function getBountyWinStats(
  user: User,
): Promise<{ bountiesWon: number; bountyEarningsBp: number }> {
  const [result] = await db
    .select({
      bountiesWon: count(),
      bountyEarningsBp: sql`
        sum(
          ${bounties.rewardBp} - coalesce((
            select sum(${bountyContributions.amountBp})
            from ${bountyContributions}
            where ${bountyContributions.bountyId} = ${bounties}.${sql.identifier("id")}
              and ${bountyContributions.userId} = ${user.identity.id}
          ), 0)
        )
      `,
    })
    .from(bounties)
    .where(
      and(
        eq(bounties.status, "completed"),
        eq(bounties.completedByOsuUserId, user.identity.osuUserId),
      ),
    );

  return {
    bountiesWon: result.bountiesWon,
    bountyEarningsBp: Number(result.bountyEarningsBp ?? 0),
  };
}
