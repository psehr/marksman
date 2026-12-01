import { BountyAttemptListResponse } from "@marksman/contracts";
import { findBountyById } from "../db/bounties";
import { db } from "../db";
import { BountyNotFoundError } from "./errors";
import { findBountyAttempts } from "../db/bounty-hunts-attempts";

export async function getBountyAttempts(
  bountyId: string,
  page: number,
): Promise<BountyAttemptListResponse> {
  const bounty = await findBountyById(db, bountyId);

  if (!bounty) throw new BountyNotFoundError();

  return await findBountyAttempts(db, bountyId, page);
}
