"use client";

import { useEffect, useRef, useState } from "react";
import type { BountyTagList } from "@marksman/contracts";
import { updateBountyTags } from "@/lib/api/bounties";
import { ApiError } from "@/lib/api/client";

/** Mount per bounty and viewer so late saves cannot update another editor. */
export function useBountyTagEditing(
  bountyId: string,
  tags: BountyTagList,
  refresh: () => Promise<void>,
) {
  const [editing, setEditing] = useState(false);
  const [draftTags, setDraftTags] = useState(tags);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    return () => { generation.current++; };
  }, []);

  function toggleEditing(value: boolean) {
    if (busy.current) return;
    setDraftTags(tags);
    setError(null);
    setEditing(value);
  }

  async function saveTags(next: BountyTagList) {
    if (busy.current || !editing) return;
    busy.current = true;
    const current = generation.current;
    setPending(true);
    setError(null);
    let saved = false;
    try {
      await updateBountyTags(bountyId, next);
      if (generation.current !== current) return;
      saved = true;
      setDraftTags(next);
      await refresh();
    } catch (error) {
      if (generation.current !== current) return;
      setError(saved
        ? "Tags saved, but bounty details could not refresh."
        : error instanceof ApiError ? error.message
        : "Could not confirm the tag change. Refresh the page to check before trying again.");
    } finally {
      if (generation.current === current) {
        busy.current = false;
        setPending(false);
      }
    }
  }

  return { editing, draftTags, pending, error, toggleEditing, saveTags };
}
