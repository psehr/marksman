import {
  RANKINGS_PAGE_SIZE,
  type RankingsPage,
  type RankingsQuery,
} from "@marksman/contracts";
import { getFunderRankings, getHunterRankings } from "../db/rankings";

export async function getRankings(query: RankingsQuery): Promise<RankingsPage> {
  switch (query.type) {
    case "hunters":
      return await getHunterRankings(query.page, RANKINGS_PAGE_SIZE);
    case "funders":
      return await getFunderRankings(query.page, RANKINGS_PAGE_SIZE);
  }
}
