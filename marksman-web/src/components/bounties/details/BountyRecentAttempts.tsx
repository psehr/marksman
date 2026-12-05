"use client";

import LoadingStatus from "@/components/ui/LoadingStatus";
import { useBountyAttempts } from "@/hooks/useBountyAttempts";
import Button from "@/components/ui/Button";
import ActionIcon from "@/components/ui/ActionIcon";
import { useState } from "react";
import BountyAttemptCard from "./BountyAttemptCard";
import { ExtendedBounty } from "@marksman/contracts";
import { aes_font } from "@/lib/fonts";

function AttemptsList({ bounty }: { bounty: ExtendedBounty }) {
  const [page, setPage] = useState(1);
  const { attempts, total, pageSize, queryStatus, refreshAttempts } =
    useBountyAttempts(bounty.id, page);

  if (queryStatus === "loading")
    return <LoadingStatus>Loading attempts...</LoadingStatus>;
  if (queryStatus === "errored") {
    return (
      <div role="alert" className="flex flex-col items-center gap-2">
        <p>Could not load attempts.</p>
        <Button onClick={refreshAttempts}>Retry</Button>
        {page > 1 && (
          <Button onClick={() => setPage(page - 1)}>Previous</Button>
        )}
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / (pageSize ?? 4)));

  const attemptList = attempts.map((attempt) => {
    return (
      <li key={attempt.id} className="min-w-0">
        <BountyAttemptCard
          attempt={attempt}
          beatmapMaxCombo={bounty.beatmap?.specs.maxCombo}
          coverUrl={
            bounty.beatmap?.covers?.["cover@2x"] ??
            bounty.beatmap?.covers?.cover
          }
        />
      </li>
    );
  });

  return (
    <div className={`flex flex-1 flex-col gap-2 w-full min-w-0 ${attempts.length === 0 ? "justify-center" : "justify-start"}`}>
      {attempts.length ? (
        <ul className="flex flex-col gap-1 min-w-0">{attemptList}</ul>
      ) : (
        <p
          className={`text-foreground-muted/30 font-bold text-center ${aes_font.className}`}
        >
          {total === 0
            ? "[ There's no attempts to show yet. ]"
            : "[ No attempts on this page. ]"}
        </p>
      )}
      {(totalPages > 1 || page > 1) && (
        <nav
          aria-label="Attempts pagination"
          className="mt-auto flex flex-wrap items-center justify-center gap-2 text-xs text-foreground-muted"
        >
          <Button
            size="sm"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ActionIcon action="back" />
          </Button>
          <span aria-live="polite">
            Page <span className="font-bold">{page}</span> of{" "}
            <span className="font-bold">{totalPages}</span>
          </span>
          <Button
            size="sm"
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            <ActionIcon action="continue" />
          </Button>
        </nav>
      )}
    </div>
  );
}

export default function BountyRecentAttempts({
  bounty,
}: {
  bounty: ExtendedBounty;
}) {
  return <AttemptsList key={bounty.id} bounty={bounty} />;
}
