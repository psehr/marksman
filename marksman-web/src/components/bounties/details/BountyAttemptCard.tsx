import GradeIcon from "@/components/osu/GradeIcon";
import ModIcon, { hasModIcon } from "@/components/osu/ModIcon";
import { BountyAttempt } from "@marksman/contracts";
import { formatDistance } from "date-fns";
import Image from "next/image";

const statusBorder = {
  pending:
    "border-accent motion-safe:animate-[attempt-pending-border_1.2s_ease-in-out_infinite]",
  invalid: "border-danger/50",
  valid: "border-success/80",
} satisfies Record<BountyAttempt["verificationStatus"], string>;

export default function BountyAttemptCard({
  attempt,
  beatmapMaxCombo,
  coverUrl,
}: {
  attempt: BountyAttempt;
  beatmapMaxCombo?: number;
  coverUrl?: string;
}) {
  const beatmap_cover = coverUrl ? (
    <Image
      src={coverUrl}
      alt="Beatmap Cover"
      fill
      className="object-cover rounded"
    />
  ) : null;

  const overlay = (
    <div
      className={`absolute inset-0 bg-linear-to-r from-card to-black/60 rounded`}
      aria-hidden
    ></div>
  );

  const winnerOverlay = (
    <div className={`absolute inset-0 bg-success/10 rounded`}></div>
  );

  return (
    <a
      className={`px-3 py-2 relative flex items-center gap-2 w-full min-w-0 bg-surface-raised border hover:border-accent focus-visible:outline-2 focus-visible:outline-accent transition-colors ${statusBorder[attempt.verificationStatus]} rounded shadow-lg`}
      href={`https://osu.ppy.sh/scores/${attempt.scoreId}`}
      target="_blank"
    >
      {beatmap_cover}
      {overlay}
      {attempt.verificationStatus === "valid" ? winnerOverlay : null}
      <div className="relative z-10 flex w-full min-w-0 items-center gap-2">
        <Image
          src={`https://a.ppy.sh/${attempt.user.osuUserId}`}
          alt=""
          width={96}
          height={96}
          className="size-10 shrink-0 rounded object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-left">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <p
              className="min-w-0 text-accent font-bold truncate"
              title={attempt.user.username}
            >
              {attempt.user.username}
            </p>
            <p
              className="shrink-0 text-foreground-muted"
              title={attempt.scoreEndedAt}
            >
              {formatDistance(attempt.scoreEndedAt, new Date(), {
                addSuffix: true,
              })}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <div className="flex min-w-0 flex-wrap items-center gap-0.5">
              {attempt.scoreEvidence.mods.length === 0 && (
                <ModIcon mod="NM" size="xs" />
              )}
              {attempt.scoreEvidence.mods.map((mod) =>
                hasModIcon(mod.acronym) ? (
                  <ModIcon mod={mod.acronym} size="xs" key={mod.acronym} />
                ) : (
                  <span
                    className="text-xs text-card font-bold p-0.5 px-1 max-w-full wrap-anywhere rounded-sm bg-danger"
                    key={mod.acronym}
                  >
                    {mod.acronym}
                  </span>
                ),
              )}
            </div>
            <div className="flex min-w-0 flex-wrap gap-x-1 text-xs text-foreground-muted tabular-nums">
              <span>{(attempt.scoreEvidence.accuracy * 100).toFixed(2)}%</span>
              {attempt.scoreEvidence.statistics.miss !== null && (
                <span title="Misses">
                  · {attempt.scoreEvidence.statistics.miss ?? 0}×
                </span>
              )}
              <span title="Combo">
                · {attempt.scoreEvidence.max_combo}
                {beatmapMaxCombo ? `/${beatmapMaxCombo}` : ""}
              </span>
            </div>
          </div>
        </div>
        {attempt.scoreEvidence.rank !== "F" ? (
          <GradeIcon grade={attempt.scoreEvidence.rank} size="md" />
        ) : (
          <span
            className="text-sm font-bold text-foreground-muted"
            aria-label="Grade: F"
          >
            F
          </span>
        )}
      </div>
    </a>
  );
}
