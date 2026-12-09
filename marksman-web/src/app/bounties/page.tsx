"use client";

import LoadingStatus from "@/components/ui/LoadingStatus";
import { useAuth } from "@/components/auth/AuthProvider";
import BountyList from "@/components/bounties/BountyList";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import BountyFilters, {
  type BountySortingMethod,
} from "@/components/bounties/BountyFilters";
import { useBounties } from "@/hooks/useBounties";
import {
  tierOptions,
  tagOptions,
  goalOptions,
  modOptions,
  parseSelection,
  parseModSelection,
  toggleSelection,
  type BountyModFilter,
} from "@/lib/bounty-filters";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ActionIcon from "@/components/ui/ActionIcon";
import { aes_font } from "@/lib/fonts";

export default function BountiesPage() {
  return (
    <Suspense fallback={<LoadingStatus>Loading bounties...</LoadingStatus>}>
      <Bounties />
    </Suspense>
  );
}

function Bounties() {
  const searchParams = useSearchParams();

  type BountyRelationship = "created" | "bookmarked" | "hunting" | null;

  const { user } = useAuth();
  const huntable = Boolean(user) && searchParams.get("huntable") === "true";

  const status = searchParams.get("status");
  const bountyType = status === "completed" ? "completed" : "open";

  const rawRelationship = searchParams.get("relationship");
  const relationship: BountyRelationship =
    rawRelationship === "created" ||
    rawRelationship === "bookmarked" ||
    rawRelationship === "hunting"
      ? rawRelationship
      : null;

  const selectedFilters = {
    tags: parseSelection(searchParams.get("tags"), tagOptions),
    tiers: parseSelection(searchParams.get("tiers"), tierOptions),
    goals: parseSelection(searchParams.get("goals"), goalOptions),
    mods: parseModSelection(searchParams.get("mods")),
  };

  const searchInput = searchParams.get("search") ?? "";

  const rawSort = searchParams.get("sort");

  const selectedSortingMethod: BountySortingMethod = {
    type:
      rawSort === "reward"
        ? "bpReward"
        : rawSort === "date"
          ? "date"
          : rawSort === "hunters"
            ? "hunters"
            : bountyType === "completed"
              ? "date"
              : "hunters",
    order: searchParams.get("order") === "asc" ? "asc" : "desc",
  };

  const rawPage = Number(searchParams.get("page") ?? 1);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const { bounties, queryStatus, total, pageSize } = useBounties({
    status: bountyType,
    huntable: huntable || undefined,
    relationship: relationship ?? "all",
    search: searchInput.trim(),
    sort:
      selectedSortingMethod.type === "bpReward"
        ? "reward"
        : selectedSortingMethod.type,
    order: selectedSortingMethod.order,
    tags: [...selectedFilters.tags],
    tiers: [...selectedFilters.tiers],
    goals: [...selectedFilters.goals],
    mods: [...selectedFilters.mods],
    page,
  });
  const hasFilters = Boolean(
    searchInput.trim() ||
    huntable ||
    selectedFilters.tags.size ||
    selectedFilters.tiers.size ||
    selectedFilters.goals.size ||
    selectedFilters.mods.size ||
    (user && relationship),
  );
  const totalPages = pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1;

  function updateFilters(
    values: Record<string, string | null>,
    replace = false,
  ) {
    // Read the current URL so consecutive changes preserve each other.
    const url = new URL(window.location.href);
    if (!("page" in values)) url.searchParams.delete("page");
    for (const [key, value] of Object.entries(values)) {
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  function toggleMod(mod: BountyModFilter) {
    const current = parseModSelection(
      new URL(window.location.href).searchParams.get("mods"),
    );
    if (mod === "NM") {
      updateFilters({ mods: current.has("NM") ? null : "NM" });
    } else {
      current.delete("NM");
      updateFilters({ mods: toggleSelection(current, mod, modOptions) });
    }
  }

  function setSelectedSortingMethod(method: BountySortingMethod) {
    updateFilters({
      sort:
        method.type === "hunters"
          ? "hunters"
          : method.type === "bpReward"
            ? "reward"
            : "date",
      order: method.order === "asc" ? "asc" : null,
    });
  }

  const pagination =
    queryStatus === "complete" && (totalPages > 1 || page > 1) ? (
      <nav
        aria-label="Bounty pagination"
        className="flex flex-wrap items-center justify-end gap-2 text-xs text-foreground-muted"
      >
        <Button
          size="sm"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() =>
            updateFilters({ page: page === 2 ? null : String(page - 1) })
          }
        >
          <ActionIcon action="back" />
        </Button>
        <span className="text-foreground-muted">
          Page <span className="font-bold">{page}</span> of{" "}
          <span className="font-bold">{totalPages}</span>
        </span>
        <Button
          size="sm"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => updateFilters({ page: String(page + 1) })}
        >
          <ActionIcon action="continue" />
        </Button>
        {page > totalPages ? (
          <Button size="sm" onClick={() => updateFilters({ page: null })}>
            First page
          </Button>
        ) : null}
      </nav>
    ) : null;

  return (
    <div className="flex flex-1 flex-col w-full items-center gap-8 py-12 px-4">
      <h1 className="sr-only">Bounty Board</h1>
      <div className="flex flex-1 flex-col w-full max-w-6xl items-center gap-4">
        <div className="flex flex-col w-full gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ButtonLink
              href="/bounties/creation-tool"
              variant="accent"
              className="font-bold"
            >
              <ActionIcon action="create" />
              Create a bounty
            </ButtonLink>
            <ButtonLink href="/wiki/bounties">
              <ActionIcon action="info" />
              Learn about bounties
            </ButtonLink>
          </div>
          <BountyFilters
            huntable={huntable}
            setHuntable={(value) => updateFilters({ huntable: value ? "true" : null })}
            selectedFilters={selectedFilters}
            onToggleTier={(tier) => {
              const current = parseSelection(
                new URL(window.location.href).searchParams.get("tiers"),
                tierOptions,
              );
              updateFilters({
                tiers: toggleSelection(current, tier, tierOptions),
              });
            }}
            onToggleGoal={(goal) => {
              const current = parseSelection(
                new URL(window.location.href).searchParams.get("goals"),
                goalOptions,
              );
              updateFilters({
                goals: toggleSelection(current, goal, goalOptions),
              });
            }}
            onToggleTag={(tag) => {
              const current = parseSelection(
                new URL(window.location.href).searchParams.get("tags"),
                tagOptions,
              );
              updateFilters({ tags: toggleSelection(current, tag, tagOptions) });
            }}
            onToggleMod={toggleMod}
            searchInput={searchInput}
            setSearchInput={(value) =>
              updateFilters({ search: value || null }, true)
            }
            bountyType={bountyType}
            setBountyType={(value) =>
              updateFilters({
                status: value === "completed" ? "completed" : null,
                sort: value === "completed" ? "date" : null,
                order: null,
              })
            }
            setSelectedSortingMethod={setSelectedSortingMethod}
            selectedSortingMethod={selectedSortingMethod}
            foundBountiesCount={total}
            relationship={relationship}
            setRelationship={(value) => {
              updateFilters({ relationship: value ? value : null });
            }}
          />
        </div>
        {pagination && (
          <div className="flex w-full items-center justify-between gap-4">
            <span
              className={`text-lg font-bold text-foreground-muted/30 ${aes_font.className}`}
            >
              {total && queryStatus === "complete"
                ? `${total.toLocaleString()} ${total === 1 ? "bounty found" : "bounties found"}`
                : null}
            </span>
            {pagination}
          </div>
        )}
        <div className="w-full max-w-6xl flex place-content-center items-center">
          {queryStatus === "complete" ? (
            <BountyList
              bounties={bounties}
              hasBounties={hasFilters || total > 0 || page > 1}
            />
          ) : null}
          {queryStatus === "loading" ? (
            <LoadingStatus>Loading bounties</LoadingStatus>
          ) : null}
          {queryStatus === "errored" ? <p>Failed to load bounties</p> : null}
        </div>
        {pagination && (
          <div className="mt-auto w-full">
            <div className="flex w-full items-center justify-between gap-4">
              <span
                className={`text-lg font-bold text-foreground-muted/30 ${aes_font.className}`}
              >
                {total && queryStatus === "complete"
                  ? `${total.toLocaleString()} ${total === 1 ? "bounty found" : "bounties found"}`
                  : null}
              </span>
              {pagination}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
