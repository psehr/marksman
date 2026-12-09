import type { ExtendedBounty } from "@marksman/contracts";
import { base_font } from "@/lib/fonts";
import GradeIcon from "@/components/osu/GradeIcon";
import GoalCategory from "./GoalCategory";
import ModsRequirement from "./ModsRequirement";
import RequirementRow from "./RequirementRow";

export default function BountyRequirements({
  bounty,
}: {
  bounty: ExtendedBounty;
}) {
  const { minimumGrade, minimumAccuracy } = bounty.goal;
  const hasAdditionalRequirements =
    minimumGrade !== undefined || minimumAccuracy !== undefined;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <section className="@container min-w-0 rounded shadow-lg shadow-black/30 bg-surface px-4 py-3 text-left">
        <h2
          className={`${base_font.className} mb-2 border-b border-border/50 pb-2 text-xs font-semibold text-foreground-muted`}
        >
          Requirements
        </h2>
        <div className="flex min-w-0 flex-col gap-2">
          <RequirementRow label="Goal">
            <GoalCategory bounty={bounty} />
          </RequirementRow>
          {hasAdditionalRequirements && (
            <RequirementRow label="Requirements">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm/6">
                {minimumGrade !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-foreground-muted">Minimum grade</span>
                    <GradeIcon grade={minimumGrade} size="md" />
                  </div>
                )}
                {minimumAccuracy !== undefined && (
                  <p className="text-foreground-muted">
                    Minimum accuracy{" "}
                    <strong className="text-accent">{minimumAccuracy}%</strong>
                  </p>
                )}
              </div>
            </RequirementRow>
          )}
          <ModsRequirement bounty={bounty} />
        </div>
      </section>
    </div>
  );
}
