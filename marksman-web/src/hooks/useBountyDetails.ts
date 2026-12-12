import { getBounty } from "@/lib/api/bounties";
import { ExtendedBounty } from "@marksman/contracts";
import { ApiError } from "@/lib/api/client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { subscribeBountyActions } from "@/lib/bounty-action-events";

export function useBountyDetails(bountyId: string) {
  const [queryStatus, setQueryStatus] = useState<
    "loading" | "errored" | "complete" | "notFound"
  >("loading");
  const [bounty, setBounty] = useState<ExtendedBounty>();
  const [refresh, setRefresh] = useState(0);
  const refreshBounty = () => {
    setRefresh((previous) => previous + 1);
  };
  const generation = useRef(0);
  const engagementRevision = useRef(0);
  const detailsRevision = useRef(0);
  const refreshFunding = async () => {
    const current = generation.current;
    const revision = ++detailsRevision.current;
    const engagement = ++engagementRevision.current;
    const updated = await getBounty(bountyId);
    if (generation.current !== current || detailsRevision.current !== revision)
      return;
    detailsRevision.current++;
    setBounty((previous) =>
      engagementRevision.current !== engagement && previous
        ? { ...updated, engagement: previous.engagement }
        : updated,
    );
  };
  const refreshEngagement = async () => {
    const current = generation.current;
    const revision = ++engagementRevision.current;
    const updated = await getBounty(bountyId);
    if (
      generation.current !== current ||
      engagementRevision.current !== revision
    )
      return;
    engagementRevision.current++;
    setBounty((previous) =>
      previous ? { ...previous, engagement: updated.engagement } : previous,
    );
  };
  const { user, refreshBalance } = useAuth();

  const balanceRefreshes = useRef(new Set<string>());

  useEffect(() => {
    if (
      !user ||
      !bounty ||
      bounty.id !== bountyId ||
      bounty.status !== "completed" ||
      bounty.completedByOsuUserId !== user.identity.osuUserId
    ) {
      return;
    }

    const key = `${bounty.id}:${user.identity.id}`;

    if (balanceRefreshes.current.has(key)) return;

    balanceRefreshes.current.add(key);

    void refreshBalance().catch(() => {
      // Keep the bounty visible if this background refresh fails.
    });
  }, [bounty, bountyId, user, refreshBalance]);

  useEffect(
    () =>
      subscribeBountyActions((event) => {
        if (event.type === "hunt-invalidated") return;
        const id = event.type === "hunt" ? event.hunt.bountyId : event.bountyId;
        if (event.userId === user?.identity.id && id === bountyId) {
          void refreshEngagement().catch(() => {});
        }
      }),
    [bountyId, user?.identity.id],
  );

  const AUTOMATIC_POLLING_INTERVAL = 5_000;

  useEffect(() => {
    generation.current++;
    let ignore = false;
    let hasLoaded = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const revision = engagementRevision.current;
        const details = detailsRevision.current;
        const bounty = await getBounty(bountyId);
        if (ignore) return;

        if (details === detailsRevision.current)
          setBounty((previous) =>
            revision !== engagementRevision.current && previous
              ? { ...bounty, engagement: previous.engagement }
              : bounty,
          );
        setQueryStatus("complete");

        hasLoaded = true;

        if (bounty.status === "open") {
          timer = setTimeout(() => void load(), AUTOMATIC_POLLING_INTERVAL);
        }
      } catch (error) {
        if (ignore) return;

        if (error instanceof ApiError && error.status === 404) {
          return setQueryStatus("notFound");
        } else if (!hasLoaded) {
          setQueryStatus("errored");
        }

        timer = setTimeout(() => void load(), AUTOMATIC_POLLING_INTERVAL);
      }
    }

    setQueryStatus("loading");
    void load();

    return () => {
      ignore = true;
      generation.current++;
      clearTimeout(timer);
    };
  }, [bountyId, refresh, user?.identity.id]);

  return {
    bounty,
    queryStatus,
    refreshBounty,
    refreshEngagement,
    refreshFunding,
  };
}
