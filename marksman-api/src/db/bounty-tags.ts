import { BountyTagList } from "@marksman/contracts";
import { db, Transaction } from ".";
import { bounties } from "./schema";
import { eq } from "drizzle-orm";

export async function updateTags(
  connection: Transaction | typeof db,
  tags: BountyTagList,
  bountyId: string,
): Promise<void> {
  await connection
    .update(bounties)
    .set({ tags })
    .where(eq(bounties.id, bountyId));
}
