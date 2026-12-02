import { base_font } from "@/lib/fonts";
import { ExtendedBounty } from "@marksman/contracts";
import GradeIcon from "@/components/osu/GradeIcon";
import Link from "next/link";

export default function GoalCategory({ bounty }: { bounty: ExtendedBounty }) {
  const BMAP_MAX_COMBO = bounty.beatmap?.specs.maxCombo;
  const MIN_REQUIRED_FC_COMBO =
    bounty.goal.type === "full_combo" && BMAP_MAX_COMBO
      ? Math.ceil(BMAP_MAX_COMBO * (bounty.goal.minimumComboRatio ?? 0.99))
      : null;

  return (
    <div className={`flex flex-col gap-4 py-2`}>
      {bounty.goal.type === "full_combo" ? (
        <>
          <p className="text-foreground font-bold">
            A <span className="text-accent">full-combo</span> is required
          </p>
          <div className={`${base_font.className} font-normal`}>
            <p className="text-xs text-foreground-muted font-bold">
              osu!stable requirements:
            </p>
            <div className="flex gap-2 place-content-center border-separate">
              <p className="text-xs text-foreground-muted">
                SCT: {(bounty.goal.minimumComboRatio ?? 0.99) * 100}%
              </p>
              {BMAP_MAX_COMBO && MIN_REQUIRED_FC_COMBO ? (
                <p className="text-xs text-foreground-muted">
                  Combo: {MIN_REQUIRED_FC_COMBO}/{BMAP_MAX_COMBO}
                </p>
              ) : null}
            </div>
            <Link
              href="/wiki/bounties#fc-ruling"
              className="text-xs text-foreground-muted underline"
            >
              Learn more
            </Link>
          </div>
        </>
      ) : null}
      {bounty.goal.type === "pass" ? (
        <div className="flex flex-col items-center">
          <p className="text-foreground font-bold">
            <span className="text-accent">Clear</span> the map without using
            No-Fail.
          </p>
        </div>
      ) : null}
      {bounty.goal.minimumGrade !== undefined ? (
        <div className="flex flex-col gap-2 items-center">
          <p className="text-foreground">
            A <span className="text-accent font-bold">minimum grade</span> is
            required
          </p>
          <GradeIcon grade={bounty.goal.minimumGrade} size="md" />
        </div>
      ) : null}
      {bounty.goal.minimumAccuracy !== undefined ? (
        <p className="text-foreground">
          Achieve at least{" "}
          <span className="text-accent font-bold">
            {bounty.goal.minimumAccuracy}%
          </span>{" "}
          accuracy
        </p>
      ) : null}
    </div>
  );
}
