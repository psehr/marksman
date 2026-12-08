import type { ExtendedBounty } from "@marksman/contracts";
import { base_font } from "@/lib/fonts";
import GradeIcon from "@/components/osu/GradeIcon";
import GoalCategory from "./GoalCategory";
import ModsRequirement from "./ModsRequirement";
import RequirementRow from "./RequirementRow";
import { BadgeLabel } from "@/components/ui/BadgeLabel";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";

export default function BountyRequirements({ bounty }: { bounty: ExtendedBounty }) {
  const { minimumGrade, minimumAccuracy } = bounty.goal;
  const hasAdditionalRequirements =
    minimumGrade !== undefined || minimumAccuracy !== undefined;

  return (
    <div className={`grid min-w-0 gap-3 ${bounty.tags.length ? "sm:grid-cols-[minmax(0,1fr)_9rem]" : ""}`}>
      <section className="@container min-w-0 rounded shadow-lg shadow-black/30 bg-surface px-4 py-3 text-left">
        <h2 className={`${base_font.className} mb-3 border-b border-border/50 pb-2 text-xs font-semibold text-foreground-muted`}>
          Requirements
        </h2>
        <div className="flex min-w-0 flex-col gap-3">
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
                    Minimum accuracy <strong className="text-accent">{minimumAccuracy}%</strong>
                  </p>
                )}
              </div>
            </RequirementRow>
          )}
          <ModsRequirement bounty={bounty} />
        </div>
      </section>
      {bounty.tags.length > 0 && (
        <section aria-label="Bounty tags" className="min-w-0 rounded shadow-lg shadow-black/30 bg-surface px-3 py-3 text-left">
          <h2 className={`${base_font.className} mb-3 border-b border-border/50 pb-2 text-xs font-semibold text-foreground-muted`}>
            Tags
          </h2>
          <ul className="flex min-w-0 flex-col gap-2">
            {bounty.tags.map((tag) => (
              <li key={tag.name} className="min-w-0 w-full">
                <BadgeLabel
                  text={tag.name}
                  label={tag.description ?? ""}
                  style={{
                    width: "100%",
                    backgroundColor: "var(--color-card)",
                    color: getBountyTagColor(tag.name),
                    borderColor: getBountyTagColor(tag.name),
                    height: "auto",
                    minHeight: "1.5rem",
                    minWidth: 0,
                    maxWidth: "100%",
                    overflowWrap: "anywhere",
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
