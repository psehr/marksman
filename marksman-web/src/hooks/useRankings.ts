"use client";

import { useEffect, useState } from "react";
import {
  RANKINGS_PAGE_SIZE,
  type RankingsPage,
  type RankingsType,
} from "@marksman/contracts";
import { getRankings } from "@/lib/api/rankings";

/** The caller owns the selected ranking and page. */
export function useRankings(type: RankingsType, page = 1) {
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([type, page, revision]);
  const [state, setState] = useState<{
    key: string;
    status: "complete" | "errored";
    data?: RankingsPage;
    dataType?: RankingsType;
    dataPage?: number;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;

    getRankings(type, page, controller.signal).then(
      (data) => {
        if (!ignore) setState({ key, status: "complete", data, dataType: type, dataPage: page });
      },
      () => {
        if (!ignore) setState((previous) => ({ ...previous, key, status: "errored" }));
      },
    );

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [type, page, key]);

  const current = state?.key === key;
  return {
    entries: state?.data?.entries ?? [],
    totalCount: state?.data?.totalCount ?? 0,
    displayedType: state?.dataType ?? type,
    displayedPage: state?.dataPage ?? page,
    hasData: state?.data !== undefined,
    pageSize: RANKINGS_PAGE_SIZE,
    queryStatus: current ? state.status : ("loading" as const),
    refreshRankings: () => setRevision((value) => value + 1),
  };
}
