import { aes_font } from "@/lib/fonts";
import { useAuth } from "../auth/AuthProvider";
import BountyTierBadge from "./BountyTierBadge";
import type { BountyTier } from "@marksman/contracts";
import {
  tierOptions,
  modOptions,
  type AdditionalBountyFilters,
  type BountyGoal,
  type BountyModFilter,
} from "@/lib/bounty-filters";
import ModIcon from "../osu/ModIcon";
import TextInput from "../ui/TextInput";
import ActionIcon from "../ui/ActionIcon";

export type BountySortingMethod = {
  type: "date" | "bpReward" | "hunters";
  order: "asc" | "desc";
};

function FilterButton({
  pressed,
  children,
  disabled = false,
  onClick,
  className,
  "aria-label": ariaLabel,
}: {
  pressed?: boolean;
  children: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 bg-surface text-sm border-border aria-pressed:border-accent aria-pressed:text-accent enabled:hover:bg-surface-hover rounded border text-foreground-muted h-10 px-4 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-20 ${className}`}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      type="button"
      // autocomplete disabling fixes a Firefox-only hydration error
      {...{ autoComplete: "off" }}
    >
      {children}
    </button>
  );
}

function IconFilterButton({
  onClick,
  pressed = false,
  children,
  className,
  "aria-label": ariaLabel,
}: {
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xs text-sm opacity-40 aria-pressed:opacity-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-accent ${className}`}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      type="button"
    >
      {children}
    </button>
  );
}

export default function BountyFilters(props: {
  huntable: boolean;
  setHuntable: (value: boolean) => void;
  searchInput: string;
  bountyType: "open" | "completed";
  setBountyType: (status: "open" | "completed") => void;
  setSearchInput: (input: string) => void;
  setSelectedSortingMethod: (input: BountySortingMethod) => void;
  selectedSortingMethod: BountySortingMethod;
  relationship: "created" | "bookmarked" | "hunting" | null;
  setRelationship: (
    relationship: "created" | "bookmarked" | "hunting" | null,
  ) => void;
  foundBountiesCount: number;
  selectedFilters: AdditionalBountyFilters;
  onToggleTier: (tier: BountyTier) => void;
  onToggleGoal: (goal: BountyGoal) => void;
  onToggleMod: (mod: BountyModFilter) => void;
}) {
  const { user } = useAuth();
  const isLogged = user?.identity !== undefined;

  return (
    <div
      className={`bg-surface border-border flex h-full w-full flex-col gap-4 rounded border p-4`}
    >
      <TextInput
        placeholder="Search bounties..."
        aria-label="Search bounties"
        value={props.searchInput}
        onChange={(event) => props.setSearchInput(event.currentTarget.value)}
        size="xl"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr_1fr]">
        <fieldset className="min-w-0">
          <legend className="mb-2 text-foreground-muted text-lg font-bold">
            Status
          </legend>
          <div className="flex flex-wrap gap-4">
            <FilterButton
              pressed={props.bountyType === "open"}
              onClick={() => props.setBountyType("open")}
            >
              <ActionIcon action="hunt" />
              Open
            </FilterButton>
            <FilterButton
              pressed={props.bountyType === "completed"}
              onClick={() => props.setBountyType("completed")}
            >
              <ActionIcon action="completed" />
              Completed
            </FilterButton>
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-foreground-muted text-lg font-bold">
            Show
          </legend>
          <div className="flex flex-wrap gap-4">
            <FilterButton
              pressed={!props.relationship || !isLogged}
              onClick={() => props.setRelationship(null)}
            >
              <ActionIcon action="browse" />
              All
            </FilterButton>
            <FilterButton
              onClick={() => props.setRelationship("hunting")}
              pressed={props.relationship === "hunting" && isLogged}
              disabled={!isLogged}
            >
              <ActionIcon action="hunt" />
              Hunting
            </FilterButton>
            <FilterButton
              pressed={props.relationship === "bookmarked" && isLogged}
              onClick={() => props.setRelationship("bookmarked")}
              disabled={!isLogged}
            >
              <ActionIcon action="bookmarked" />
              Bookmarked
            </FilterButton>
            <FilterButton
              pressed={props.relationship === "created" && isLogged}
              onClick={() => props.setRelationship("created")}
              disabled={!isLogged}
            >
              <ActionIcon action="create" />
              Created
            </FilterButton>
          </div>
        </fieldset>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="bounty-sort"
            className="text-foreground-muted text-lg font-bold"
          >
            Sort by
          </label>
          <div className="relative flex gap-2">
            <span
              className="pointer-events-none absolute inset-y-0 left-3 flex w-5 items-center justify-center text-foreground-muted"
              aria-hidden="true"
            >
              {props.selectedSortingMethod.type === "hunters" ? (
                <ActionIcon action="hunt" />
              ) : null}
              {props.selectedSortingMethod.type === "date" ? (
                <ActionIcon action="calendar" />
              ) : null}
              {props.selectedSortingMethod.type === "bpReward" ? (
                <ActionIcon action="economy" />
              ) : null}
            </span>
            <select
              id="bounty-sort"
              className="rounded border text-foreground-muted border-border bg-surface h-10 text-sm pl-10 pr-8 font-[inherit] [&>option]:font-[inherit]"
              value={props.selectedSortingMethod.type}
              onChange={(event) => {
                const type = event.currentTarget.value;
                if (
                  type !== "date" &&
                  type !== "bpReward" &&
                  type !== "hunters"
                )
                  return;

                props.setSelectedSortingMethod({
                  ...props.selectedSortingMethod,
                  type,
                });
              }}
            >
              <option value="hunters">Ongoing hunts</option>
              <option value="date">
                {props.bountyType === "completed"
                  ? "Completion date"
                  : "Creation date"}
              </option>
              <option value="bpReward">BP Reward</option>
            </select>
            <FilterButton
              onClick={() => {
                props.setSelectedSortingMethod({
                  type: props.selectedSortingMethod.type,
                  order:
                    props.selectedSortingMethod.order === "asc"
                      ? "desc"
                      : "asc",
                });
              }}
              aria-label={
                props.selectedSortingMethod.order === "asc"
                  ? "Ascending order; switch to descending"
                  : "Descending order; switch to ascending"
              }
              className="text-lg font-bold"
            >
              {props.selectedSortingMethod.order === "asc" ? "↑" : "↓"}
            </FilterButton>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-y-3 border-t border-border pt-4 sm:grid-cols-[1fr_auto]">
        <details className="col-span-full row-start-2 min-w-0 sm:row-start-1">
          <summary className="cursor-pointer text-foreground-muted sm:pr-40">
            Show additional filters
          </summary>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <fieldset className="min-w-0">
              <legend className="mb-2 text-foreground-muted font-bold">
                Reward Tier
              </legend>
              <div className="overflow-x-auto">
                <div className="grid w-max grid-cols-[repeat(3,6rem)] gap-2">
                  {tierOptions.map((tier) => (
                    <IconFilterButton
                      onClick={() => props.onToggleTier(tier)}
                      pressed={props.selectedFilters.tiers.has(tier)}
                      key={tier}
                    >
                      <BountyTierBadge tier={tier} size="md" className="w-full" />
                    </IconFilterButton>
                  ))}
                </div>
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-foreground-muted font-bold">
                Goal Type
              </legend>
              <div className="grid w-max grid-cols-[repeat(2,7rem)] gap-2">
                <IconFilterButton
                  onClick={() => props.onToggleGoal("full_combo")}
                  pressed={props.selectedFilters.goals.has("full_combo")}
                  className="bg-card font-bold w-full px-4 border border-accent text-accent rounded-xs h-8"
                >
                  Full-Combo
                </IconFilterButton>
                <IconFilterButton
                  onClick={() => props.onToggleGoal("pass")}
                  pressed={props.selectedFilters.goals.has("pass")}
                  className="bg-card font-bold w-full px-4 border border-danger text-danger rounded-xs h-8"
                >
                  Clear/Pass
                </IconFilterButton>
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-foreground-muted font-bold">
                Mods
              </legend>
              <div className="grid w-max grid-cols-[repeat(4,3rem)] gap-2">
                {modOptions.map((mod) => (
                  <IconFilterButton
                    onClick={() => props.onToggleMod(mod)}
                    pressed={props.selectedFilters.mods.has(mod)}
                    key={mod}
                    className="flex w-full items-center justify-center"
                  >
                    <ModIcon mod={mod} size="md" />
                  </IconFilterButton>
                ))}
              </div>
            </fieldset>
          </div>
        </details>
        <label className="relative z-10 row-start-1 flex items-center justify-self-end self-start gap-2 whitespace-nowrap text-sm text-foreground-muted sm:col-start-2">
          <input
            type="checkbox"
            checked={props.huntable && isLogged}
            disabled={!isLogged}
            onChange={(event) => props.setHuntable(event.currentTarget.checked)}
            className="size-4 accent-accent"
          />
          Huntable only
        </label>
      </div>
    </div>
  );
}
