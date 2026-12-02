import GradeIcon from "@/components/osu/GradeIcon";
import ModIcon from "@/components/osu/ModIcon";
import { BountyAttempt, modsSchema } from "@marksman/contracts";
import { formatDistance } from "date-fns";
import Image from "next/image";
import { z } from "zod";

type IconMod = z.infer<typeof modsSchema>[number];

function hasModIcon(acronym: string): acronym is IconMod {
  return modsSchema.element.safeParse(acronym).success;
}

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
      className={`px-2 py-1 relative flex flex-wrap items-center content-center gap-x-2 gap-y-1 w-full min-w-0 min-h-12 bg-surface-raised border hover:border-accent focus-visible:outline-2 focus-visible:outline-accent transition-colors ${statusBorder[attempt.verificationStatus]} rounded shadow-lg place-content-between`}
      href={`https://osu.ppy.sh/scores/${attempt.scoreId}`}
      target="_blank"
    >
      {beatmap_cover}
      {overlay}
      {attempt.verificationStatus === "valid" ? winnerOverlay : null}
      <div className="gap-2 flex z-10 min-w-0 flex-[1_1_9rem] items-center">
        <Image
          src={`https://a.ppy.sh/${attempt.user.osuUserId}`}
          alt=""
          width={96}
          height={96}
          className="size-8 shrink-0 rounded object-cover"
        />
        <div className="text-xs text-left min-w-0">
          <p
            className="text-accent font-bold truncate"
            title={attempt.user.username}
          >
            {attempt.user.username}
          </p>
          <p
            className="text-foreground-muted italic"
            title={attempt.scoreEndedAt}
          >
            {formatDistance(attempt.scoreEndedAt, new Date(), {
              addSuffix: true,
            })}
          </p>
        </div>
      </div>
      <div className="gap-2 flex flex-wrap z-10 min-w-0 flex-[1_1_12rem] items-center content-center justify-end">
        <div className="flex flex-1 min-w-0 flex-wrap items-center justify-end gap-1">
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
        <div className="text-xs text-end text-foreground-muted shrink-0">
          <p>{(attempt.scoreEvidence.accuracy * 100).toFixed(2)}%</p>
          <p
            title={[
              attempt.scoreEvidence.statistics.miss !== null
                ? `Misses: ${attempt.scoreEvidence.statistics.miss ?? 0}`
                : null,
              beatmapMaxCombo
                ? `Combo: ${attempt.scoreEvidence.max_combo} / ${beatmapMaxCombo}`
                : null,
            ]
              .filter(Boolean)
              .join(" • ")}
          >
            {attempt.scoreEvidence.statistics.miss !== null
              ? `${attempt.scoreEvidence.statistics.miss ?? 0}x`
              : null}
            {attempt.scoreEvidence.statistics.miss !== null && beatmapMaxCombo
              ? " • "
              : null}
            {beatmapMaxCombo
              ? `${attempt.scoreEvidence.max_combo} / ${beatmapMaxCombo}`
              : null}
          </p>
        </div>
        {attempt.scoreEvidence.rank !== "F" ? (
          <GradeIcon grade={attempt.scoreEvidence.rank} />
        ) : (
          <span>F</span>
        )}
      </div>
    </a>
  );
}
