"use client";

import LoadingStatus from "@/components/ui/LoadingStatus";
import { Fragment } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useParams, notFound } from "next/navigation";
import BountyActions, {
  type AvailableActions,
} from "@/components/bounties/details/BountyActions";
import BountyRequirements from "@/components/bounties/details/BountyRequirements";
import BountyTags from "@/components/bounties/details/BountyTags";
import { BeatmapCard } from "@/components/beatmaps/BeatmapCard";
import { useBountyDetails } from "@/hooks/useBountyDetails";
import BountyCard from "@/components/bounties/BountyCard";
import { InfoSection } from "@/components/ui/InfoSection";
import Button from "@/components/ui/Button";
import { useBountyView } from "@/hooks/useBountyView";
import UserStatsCardContainer from "@/components/users/UserStatsCard";
import StatContainer from "@/components/users/StatContainer";
import BountyFunding from "@/components/bounties/details/BountyFunding";
import BountyFundingBreakdown from "@/components/bounties/details/BountyFundingBreakdown";
import BountyRecentAttempts from "@/components/bounties/details/BountyRecentAttempts";

export default function BountyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { view, setView } = useBountyView();
  const {
    bounty,
    queryStatus,
    refreshBounty,
    refreshEngagement,
    refreshFunding,
  } = useBountyDetails(id);

  const { user } = useAuth();

  const isAuthenticated = user !== null;
  const isOpen = bounty?.status === "open";
  const isOwner = bounty?.creatorOsuUserId === user?.identity.osuUserId;

  const availableActions: AvailableActions = {
    canCancel: isAuthenticated && isOpen && isOwner,
    canHunt: isAuthenticated && !isOwner && isOpen,
  };

  if (queryStatus === "notFound") {
    return notFound();
  } else {
    return (
      <div className="flex flex-col w-full h-full place-content-center items-center py-12 px-4 gap-8">
        <h1 className="sr-only">Bounty Details</h1>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] w-full max-w-6xl h-fit gap-x-8 gap-y-4">
          {queryStatus === "complete" && bounty ? (
            <>
              <div className="flex min-w-0 flex-col gap-4 lg:row-span-2 lg:grid lg:grid-rows-subgrid">
                <BountyCard bounty={bounty} />
                <div className="flex min-w-0 flex-col gap-4">
                  <BountyFunding bounty={bounty} refresh={refreshFunding}>
                    {(fundingAction) => (
                      <BountyActions
                        bounty={bounty}
                        refresh={refreshBounty}
                        refreshEngagement={refreshEngagement}
                        availableActions={availableActions}
                        isAuthenticated={isAuthenticated}
                        fundingAction={fundingAction}
                      />
                    )}
                  </BountyFunding>

                  {bounty.beatmap && (
                    <section
                      aria-label="Beatmap requirement"
                      className="min-w-0 font-bold"
                    >
                      <BeatmapCard beatmapMetadata={bounty.beatmap} />
                    </section>
                  )}
                  <BountyTags
                    key={`${bounty.id}:${user?.identity.id ?? "guest"}`}
                    bountyId={bounty.id}
                    tags={bounty.tags}
                    refresh={refreshFunding}
                    canEdit={isOwner}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-4 lg:row-span-2 lg:grid lg:grid-rows-subgrid">
                <BountyRequirements bounty={bounty} />
                <div className="flex min-w-0 flex-col gap-4">
                  <div className="grid grid-cols-2 w-full gap-4">
                    <UserStatsCardContainer
                      cols={1}
                      size="lg"
                      className="lg:h-auto lg:min-h-26"
                    >
                      <StatContainer
                        stat={bounty.engagement.hunterCount}
                        title={
                          bounty.engagement.hunterCount > 1
                            ? "Ongoing Hunts"
                            : "Ongoing Hunt"
                        }
                        unit="count"
                      />
                    </UserStatsCardContainer>
                    <UserStatsCardContainer
                      cols={1}
                      size="lg"
                      className="lg:h-auto lg:min-h-26"
                    >
                      <StatContainer
                        stat={bounty.engagement.bookmarkCount}
                        title={
                          bounty.engagement.bookmarkCount > 1
                            ? "Bookmarks"
                            : "Bookmark"
                        }
                        unit="count"
                      />
                    </UserStatsCardContainer>
                  </div>
                  <div
                    role="group"
                    aria-label="Bounty views"
                    className="flex w-full flex-col sm:flex-row flex-wrap justify-center items-center bg-surface rounded shadow-lg shadow-black/30"
                  >
                    {(
                      [
                        ["attempts", "Attempts"],
                        ["activity", "Activity"],
                        ["funding", "Funding"],
                      ] as const
                    ).map(([value, label], index) => (
                      <Fragment key={label}>
                        {index > 0 ? (
                          <span
                            aria-hidden="true"
                            className="text-border hidden md:inline"
                          >
                            •
                          </span>
                        ) : null}
                        <Button
                          variant="textual"
                          size="md"
                          aria-pressed={view === value}
                          onClick={() => setView(value)}
                        >
                          {label}
                        </Button>
                      </Fragment>
                    ))}
                  </div>
                  {view === "attempts" ? (
                    <InfoSection
                      appearance="shadow"
                      title="Recent Attempts"
                      className="min-h-0 lg:flex-1"
                      contentClassName="mx-4 my-2 flex min-w-0 flex-1 flex-col items-stretch justify-start text-foreground-muted"
                    >
                      <BountyRecentAttempts bounty={bounty} />
                    </InfoSection>
                  ) : view === "activity" ? (
                    <InfoSection title="Recent Activity" appearance="shadow">
                      This section is not ready yet
                    </InfoSection>
                  ) : (
                    <BountyFundingBreakdown
                      bountyId={bounty.id}
                      rewardBp={bounty.rewardBp}
                    />
                  )}
                </div>
              </div>
              <InfoSection
                title="Comments"
                appearance="shadow"
                className="mt-4 min-w-0 lg:col-span-2"
              >
                <p>Comments coming soon.</p>
              </InfoSection>
            </>
          ) : null}
          {queryStatus === "loading" ? (
            <LoadingStatus>Loading bounty...</LoadingStatus>
          ) : null}
          {queryStatus === "errored" ? <p>Could not load bounty</p> : null}
        </div>
      </div>
    );
  }
}
