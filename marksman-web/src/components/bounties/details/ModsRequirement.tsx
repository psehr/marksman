import type { ExtendedBounty } from "@marksman/contracts";
import ModIcon from "@/components/osu/ModIcon";
import RequirementRow from "./RequirementRow";

export default function ModsRequirement({ bounty }: { bounty: ExtendedBounty }) {
  const { required, forbidden, allowOtherMods } = bounty.goal.modRequirement;

  if (allowOtherMods && required.length === 0 && forbidden.length === 0) {
    return (
      <RequirementRow label="Mods">
        <p className="text-sm/6 text-foreground-muted">Any supported mods are allowed</p>
      </RequirementRow>
    );
  }

  if (!allowOtherMods) {
    return (
      <RequirementRow label="Exact mods">
        <div className="flex flex-col gap-1">
          <div className="flex min-w-0 flex-wrap gap-1">
            {required.length ? required.map((mod) => (
              <ModIcon mod={mod} key={mod} size="sm" />
            )) : <ModIcon mod="NM" size="sm" />}
          </div>
          <p className="text-xs text-foreground-muted">Additional mods are forbidden.</p>
        </div>
      </RequirementRow>
    );
  }

  return (
    <>
      <RequirementRow label="Required mods">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {required.length ? required.map((mod) => (
            <ModIcon mod={mod} key={mod} size="sm" />
          )) : <p className="text-sm/6 text-foreground-muted">None</p>}
        </div>
      </RequirementRow>
      <RequirementRow label="Forbidden mods">
        <div className="flex flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {forbidden.length ? forbidden.map((mod) => (
              <ModIcon mod={mod} key={mod} size="sm" crossed />
            )) : <p className="text-sm/6 text-foreground-muted">None</p>}
          </div>
          <p className="text-xs text-foreground-muted">Additional supported mods are allowed.</p>
        </div>
      </RequirementRow>
    </>
  );
}
