import {
  bountyAttemptListQuerySchema,
  bountyAttemptListResponseSchema,
  bountyListResponseSchema,
  bountyContributionRequestSchema,
  bountyContributionSchema,
  type BountyContributionRequest,
  bountySchema,
  createBountySchema,
  type CreateBountyInput,
  extendedBountySchema,
  type BountyListResponse,
  type BountySearchQuery,
  bountyFundingBreakdownSchema,
  bountyTagListSchema,
  type BountyTagList,
} from "@marksman/contracts";
import { apiFetch } from "./client";
import { z } from "zod";

export async function getBountyAttempts(
  bountyId: string,
  page = 1,
  signal?: AbortSignal,
) {
  const query = bountyAttemptListQuerySchema.parse({ page });
  const params = new URLSearchParams({ page: String(query.page) });
  return bountyAttemptListResponseSchema.parse(
    await apiFetch(`/bounties/${encodeURIComponent(bountyId)}/attempts?${params}`, {
      method: "GET",
      signal,
    }),
  );
}

export async function contributeToBounty(
  bountyId: string,
  input: BountyContributionRequest,
) {
  return bountyContributionSchema.parse(
    await apiFetch(`/bounties/${encodeURIComponent(bountyId)}/contributions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bountyContributionRequestSchema.parse(input)),
    }),
  );
}

export async function cancelBounty(bountyId: string) {
  return z.object({ bounty: bountySchema }).parse(
    await apiFetch(`/bounties/${encodeURIComponent(bountyId)}/cancel`, {
      method: "POST",
    }),
  ).bounty;
}

export async function setBountyBookmark(bountyId: string, bookmarked: boolean) {
  await apiFetch(
    `/bounties/${encodeURIComponent(bountyId)}/${bookmarked ? "bookmark" : "unbookmark"}`,
    { method: "POST" },
  );
}

export async function updateBountyTags(
  bountyId: string,
  tags: BountyTagList,
): Promise<void> {
  await apiFetch(`/bounties/${encodeURIComponent(bountyId)}/tags`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tags: bountyTagListSchema.parse(tags) }),
  });
}

export async function getBounty(bountyId: string) {
  return extendedBountySchema.parse(
    await apiFetch(`/bounties/${encodeURIComponent(bountyId)}`, {
      method: "GET",
    }),
  );
}

export async function getBounties(
  query: Partial<BountySearchQuery> = {},
  signal?: AbortSignal,
): Promise<BountyListResponse> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const search = params.toString();
  return bountyListResponseSchema.parse(
    await apiFetch(`/bounties${search ? `?${search}` : ""}`, {
      method: "GET",
      signal,
    }),
  );
}

export async function getBookmarkedBounties() {
  return extendedBountySchema
    .array()
    .parse(await apiFetch(`/users/me/bookmarked-bounties`, { method: "GET" }));
}

export async function createBounty(input: CreateBountyInput) {
  return z.object({ bounty: bountySchema }).parse(
    await apiFetch("/bounties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(createBountySchema.parse(input)),
    }),
  ).bounty;
}

export async function getBountyFundingBreakdown(bountyId: string) {
  return bountyFundingBreakdownSchema.parse(
    await apiFetch(`/bounties/${encodeURIComponent(bountyId)}/contributions`, {
      method: "GET",
    }),
  );
}
