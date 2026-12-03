import { base_font } from "@/lib/fonts";
import type { ExtendedBounty } from "@marksman/contracts";
import Link from "next/link";

export default function GoalCategory({ bounty }: { bounty: ExtendedBounty }) {
  const BMAP_MAX_COMBO = bounty.beatmap?.specs.maxCombo;
  const MIN_REQUIRED_FC_COMBO =
    bounty.goal.type === "full_combo" && BMAP_MAX_COMBO
      ? Math.ceil(BMAP_MAX_COMBO * (bounty.goal.minimumComboRatio ?? 0.99))
      : null;

  return (
    <div className="flex flex-col gap-1">
      {bounty.goal.type === "full_combo" ? (
        <>
          <p className="text-accent font-bold">Full-Combo</p>
          <div className={`${base_font.className} font-normal`}>
            <p className="text-xs text-foreground-muted font-bold">
              osu!stable requirements:
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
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
      {bounty.goal.type === "pass" && (
        <p className="text-accent font-bold">Clear/Pass</p>
      )}
    </div>
  );
}
