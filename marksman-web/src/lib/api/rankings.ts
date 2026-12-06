import {
  rankingsPageSchema,
  rankingsQuerySchema,
  type RankingsPage,
  type RankingsType,
} from "@marksman/contracts";
import { apiFetch } from "./client";

export async function getRankings(
  type: RankingsType,
  page = 1,
  signal?: AbortSignal,
): Promise<RankingsPage> {
  const query = rankingsQuerySchema.parse({ type, page });
  const params = new URLSearchParams({
    type: query.type,
    page: String(query.page),
  });

  return rankingsPageSchema.parse(
    await apiFetch(`/rankings?${params}`, {
      method: "GET",
      signal,
    }),
  );
}
