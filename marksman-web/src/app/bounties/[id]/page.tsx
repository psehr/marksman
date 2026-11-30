"use client";

import { Fragment } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useParams, notFound } from "next/navigation";
import BountyActions, {
  type AvailableActions,
} from "@/components/bounties/details/BountyActions";
import GoalCategory from "@/components/bounties/details/GoalCategory";
import ModsRequirement from "@/components/bounties/details/ModsRequirement";
import BeatmapRequirement from "@/components/bounties/details/BeatmapRequirement";
import { useBountyDetails } from "@/hooks/useBountyDetails";
import BountyCard from "@/components/bounties/BountyCard";
import { InfoSection } from "@/components/ui/InfoSection";
import Button from "@/components/ui/Button";
import { useBountyView } from "@/hooks/useBountyView";
import UserStatsCardContainer from "@/components/users/UserStatsCard";
import StatContainer from "@/components/users/StatContainer";
import BountyFunding from "@/components/bounties/details/BountyFunding";
import BountyFundingBreakdown from "@/components/bounties/details/BountyFundingBreakdown";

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
  const isBookmarked = bounty?.engagement.isBookmarkedByCurrentUser === true;

  const availableActions: AvailableActions = {
    canCancel: isAuthenticated && isOpen && isOwner,
    canHunt: isAuthenticated && !isOwner && isOpen,
    canBookmark: isAuthenticated && !isOwner && isOpen && !isBookmarked,
    canUnbookmark: isAuthenticated && !isOwner && isBookmarked,
  };

  if (queryStatus === "notFound") {
    return notFound();
  } else {
    return (
      <div className="flex flex-col w-full h-full place-content-center items-center py-12 px-4 gap-8">
        <h1 className="sr-only">Bounty Details</h1>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] w-full max-w-6xl h-fit gap-8">
          {queryStatus === "complete" && bounty ? (
            <>
              <div className="flex flex-col gap-4 min-w-0">
                <BountyCard bounty={bounty} />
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoSection title="Goal">
                    <GoalCategory bounty={bounty} />
                  </InfoSection>

                  <InfoSection title="Mods">
                    <ModsRequirement bounty={bounty} />
                  </InfoSection>

                  <InfoSection title="Beatmap" className="col-span-full">
                    <BeatmapRequirement bounty={bounty} />
                  </InfoSection>
                </div>
                <div className="grid grid-cols-2 w-full gap-4">
                  <UserStatsCardContainer cols={1} size="lg">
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
                  <UserStatsCardContainer cols={1} size="lg">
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
              </div>
              <div className="flex flex-col gap-4 min-w-0">
                <div
                  role="group"
                  aria-label="Bounty views"
                  className="flex w-full flex-col sm:flex-row flex-wrap justify-center items-center bg-surface rounded border border-border"
                >
                  {(
                    [
                      ["activity", "Activity"],
                      ["funding", "Funding"],
                      ["comments", "Comments"],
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
                {view === "activity" ? (
                  <div className="grid grid-cols-1 gap-4">
                    <div className="flex flex-col items-center">
                      <h2 className="sr-only">Recent Attempts</h2>
                      <p className="text-xs italic w-full text-center text-foreground-muted">
                        Recent recorded attempts from hunters on this bounty
                      </p>
                    </div>
                    <div className="flex flex-col items-center">
                      <h2 className="sr-only">Recent Activity</h2>
                      <p className="text-xs italic w-full text-center text-foreground-muted">
                        Bounty activity feed
                      </p>
                    </div>
                  </div>
                ) : view === "funding" ? (
                  <BountyFundingBreakdown
                    bountyId={bounty.id}
                    rewardBp={bounty.rewardBp}
                  />
                ) : (
                  <InfoSection title="Comments">
                    <p>Comments coming soon.</p>
                  </InfoSection>
                )}
              </div>
            </>
          ) : null}
          {queryStatus === "loading" ? <p>Loading bounty...</p> : null}
          {queryStatus === "errored" ? <p>Could not load bounty</p> : null}
        </div>
      </div>
    );
  }
}
