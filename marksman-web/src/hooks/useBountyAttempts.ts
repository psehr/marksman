"use client";

import { useEffect, useState } from "react";
import type { BountyAttemptListResponse } from "@marksman/contracts";
import { getBountyAttempts } from "@/lib/api/bounties";

/** The caller owns the page and mounts this hook when the attempts view is needed. */
export function useBountyAttempts(bountyId: string, page = 1) {
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([bountyId, page, revision]);
  const [state, setState] = useState<{
    key: string;
    status: "complete" | "errored";
    data?: BountyAttemptListResponse;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;
    let hasLoaded = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const data = await getBountyAttempts(bountyId, page, controller.signal);
        if (ignore) return;
        hasLoaded = true;
        setState({ key, status: "complete", data });
      } catch {
        // Keep the last successful page visible during a background failure.
        if (!ignore && !hasLoaded) setState({ key, status: "errored" });
      } finally {
        if (!ignore) timer = setTimeout(() => void load(), 3_000);
      }
    }

    void load();

    return () => {
      ignore = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [bountyId, page, key]);

  const current = state?.key === key;
  return {
    attempts: current ? (state.data?.items ?? []) : [],
    total: current ? (state.data?.total ?? 0) : 0,
    pageSize: current ? state.data?.pageSize : undefined,
    queryStatus: current ? state.status : ("loading" as const),
    refreshAttempts: () => setRevision((value) => value + 1),
  };
}
