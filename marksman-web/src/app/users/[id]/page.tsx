"use client";

import LoadingStatus from "@/components/ui/LoadingStatus";
import { AuthButton } from "@/components/auth/AuthButton";
import Button from "@/components/ui/Button";
import { InfoSection } from "@/components/ui/InfoSection";
import { DailyClaim } from "@/components/users/DailyClaim";
import { EventHistory } from "@/components/users/EventHistory";
import { LedgerEntries } from "@/components/users/LedgerEntries";
import { MainSection } from "@/components/users/MainSection";
import { PageSelector } from "@/components/users/PageSelector";
import { UserCard } from "@/components/users/UserCard";
import { useUserProfile } from "@/hooks/useUserProfile";
import { PROFILE_HISTORY_PAGE_SIZE } from "@marksman/contracts";
import { notFound, useParams } from "next/navigation";
import ProfileBountySlots from "@/components/users/ProfileBountySlots";
import { Suspense } from "react";
import BountyList from "@/components/bounties/BountyList";
import UserStatsCard from "@/components/users/UserStatsCard";
import StatContainer from "@/components/users/StatContainer";
import { useProfileId } from "@/hooks/useProfileId";

export default function UserPage() {
  return (
    <Suspense fallback={<LoadingStatus>Loading profile...</LoadingStatus>}>
      <ResolvedUserProfile />
    </Suspense>
  );
}

function ResolvedUserProfile() {
  const { id } = useParams<{ id: string }>();
  const resolution = useProfileId(id);

  switch (resolution.status) {
    case "loading":
      return <LoadingStatus>Loading profile...</LoadingStatus>;
    case "notFound":
      return notFound();
    case "errored":
      return <p>Could not load profile. Please try again.</p>;
    case "complete":
      return <UserProfile key={resolution.id} id={resolution.id} />;
  }
}

function UserProfile({ id }: { id: string }) {
  const {
    user,
    detailedUser,
    userQueryStatus,
    userIsPageOwner,
    ledgerEntries,
    ledgerQueryStatus,
    ledgerPage,
    setLedgerPage,
    refreshLedger,
    events,
    eventsQueryStatus,
    eventsPage,
    setEventsPage,
    refreshEvents,
    claimed,
    claimPending,
    claimStatusLoading,
    claimStatusError,
    refreshClaimStatus,
    claimMessage,
    claimError,
    claimDailyReward,
    hunts,
    refreshHunts,
    huntsQueryStatus,
    view,
    setView,
    createdBounties,
    createdBountiesTotal,
    createdBountiesPageSize,
    createdBountiesQueryStatus,
    createdBountiesStatus,
    setCreatedBountiesStatus,
    createdBountiesPage,
    setCreatedBountiesPage,
    refreshCreatedBounties,
    wonBounties,
    wonBountiesTotal,
    wonBountiesPageSize,
    wonBountiesQueryStatus,
    wonBountiesPage,
    setWonBountiesPage,
    refreshWonBounties,
  } = useUserProfile(id);

  if (userQueryStatus === "loading") {
    return (
      <div className="flex size-full place-content-center items-center">
        <LoadingStatus>Loading...</LoadingStatus>
      </div>
    );
  }

  if (userQueryStatus === "notFound") {
    return notFound();
  }

  if (userQueryStatus === "errored") {
    return (
      <div className="flex size-full place-content-center items-center">
        <p>500 Internal Error</p>
      </div>
    );
  }

  if (userQueryStatus === "complete" && detailedUser) {
    let content;
    switch (view) {
      case "activity":
        content = (
          <>
            <InfoSection
              title="Activity"
              className="min-w-0 h-96"
              contentClassName="flex min-h-0 flex-1 flex-col p-4"
            >
              {eventsQueryStatus === "loading" ? <LoadingStatus>Loading...</LoadingStatus> : null}
              {eventsQueryStatus === "errored" ? (
                <div className="flex gap-2">
                  <p>Error loading events</p>
                  <Button size="sm" onClick={() => refreshEvents()}>
                    Retry
                  </Button>
                </div>
              ) : null}
              {eventsQueryStatus === "complete" && events ? (
                <div className="flex min-h-0 flex-1 flex-col gap-4">
                  <EventHistory events={events} />
                  <div className="mt-auto shrink-0 self-center">
                    <PageSelector
                      entriesLength={events.length}
                      pageSize={PROFILE_HISTORY_PAGE_SIZE}
                      selectedPage={eventsPage}
                      setSelectedPage={setEventsPage}
                    />
                  </div>
                </div>
              ) : null}
            </InfoSection>

            {userIsPageOwner ? (
              <InfoSection
                title="Transactions"
                className="min-w-0 h-96"
                contentClassName="flex min-h-0 flex-1 flex-col p-4"
              >
                {userIsPageOwner && ledgerQueryStatus === "loading" ? (
                  <LoadingStatus>Loading...</LoadingStatus>
                ) : null}
                {userIsPageOwner && ledgerQueryStatus === "errored" ? (
                  <div className="flex gap-2">
                    <p>Error loading ledger</p>
                    <Button size="sm" onClick={() => refreshLedger()}>
                      Retry
                    </Button>
                  </div>
                ) : null}
                {userIsPageOwner &&
                ledgerQueryStatus === "complete" &&
                ledgerEntries ? (
                  <div className="flex min-h-0 flex-1 flex-col gap-4">
                    <LedgerEntries entries={ledgerEntries} />
                    <div className="mt-auto shrink-0 self-center">
                      <PageSelector
                        entriesLength={ledgerEntries.length}
                        pageSize={PROFILE_HISTORY_PAGE_SIZE}
                        selectedPage={ledgerPage}
                        setSelectedPage={setLedgerPage}
                      />
                    </div>
                  </div>
                ) : null}
              </InfoSection>
            ) : null}
          </>
        );
        break;
      case "hunting":
        content = (
          <div className="col-span-full">
            {huntsQueryStatus === "complete" ? (
              <div className="grid lg:grid-cols-2 col-span-full gap-4">
                <ProfileBountySlots hunts={hunts} />
              </div>
            ) : null}
            {huntsQueryStatus === "loading" ? <LoadingStatus>Loading hunts...</LoadingStatus> : null}
            {huntsQueryStatus === "errored" ? (
              <>
                <p>Error loading hunts</p>
                <Button size="sm" onClick={refreshHunts}>
                  Retry
                </Button>
              </>
            ) : null}
          </div>
        );
        break;
      case "created":
        content = (
          <div className="col-span-full flex items-center flex-col gap-8">
            <div className="flex flex-wrap w-full items-center place-content-center gap-2">
              <Button
                variant="textual"
                size="sm"
                onClick={() => setCreatedBountiesStatus("open")}
                aria-pressed={createdBountiesStatus === "open"}
              >
                Open
              </Button>
              <span className="text-border hidden md:inline">•</span>
              <Button
                variant="textual"
                size="sm"
                onClick={() => setCreatedBountiesStatus("completed")}
                aria-pressed={createdBountiesStatus === "completed"}
              >
                Closed
              </Button>
              <span className="text-border hidden md:inline">•</span>
              <Button
                variant="textual"
                size="sm"
                onClick={() => setCreatedBountiesStatus("cancelled")}
                aria-pressed={createdBountiesStatus === "cancelled"}
              >
                Cancelled
              </Button>
            </div>

            {createdBountiesQueryStatus === "complete" ? (
              <BountyList bounties={createdBounties} hasBounties />
            ) : null}
            {createdBountiesQueryStatus === "loading" ? (
              <LoadingStatus>Loading...</LoadingStatus>
            ) : null}
            {createdBountiesQueryStatus === "errored" ? (
              <>
                <p>Error loading bounties</p>
                <Button variant="textual" onClick={refreshCreatedBounties}>
                  Retry
                </Button>
              </>
            ) : null}
            {createdBountiesQueryStatus === "complete" &&
            createdBountiesPageSize !== undefined ? (
              <PageSelector
                entriesLength={createdBounties.length}
                total={createdBountiesTotal}
                pageSize={createdBountiesPageSize}
                selectedPage={createdBountiesPage}
                setSelectedPage={setCreatedBountiesPage}
              />
            ) : null}
          </div>
        );
        break;
      case "won":
        content = (
          <div className="col-span-full flex items-center flex-col gap-8">
            {wonBountiesQueryStatus === "complete" ? (
              <BountyList bounties={wonBounties} hasBounties />
            ) : null}
            {wonBountiesQueryStatus === "loading" ? <LoadingStatus>Loading...</LoadingStatus> : null}
            {wonBountiesQueryStatus === "errored" ? (
              <>
                <p>Error loading bounties</p>
                <Button variant="textual" onClick={refreshWonBounties}>
                  Retry
                </Button>
              </>
            ) : null}
            {wonBountiesQueryStatus === "complete" &&
            wonBountiesPageSize !== undefined ? (
              <PageSelector
                entriesLength={wonBounties.length}
                total={wonBountiesTotal}
                pageSize={wonBountiesPageSize}
                selectedPage={wonBountiesPage}
                setSelectedPage={setWonBountiesPage}
              />
            ) : null}
          </div>
        );
        break;
    }

    return (
      <div className="w-full py-12 px-4 gap-8 flex flex-col place-content-center items-center">
        <h1 className="sr-only">Marksman Profile</h1>
        <MainSection>
          <div className="w-full">
            <div className="w-full flex flex-col lg:flex-row justify-between gap-4 pb-8 max-lg:[&>*]:w-full max-lg:[&>*]:max-w-none">
              <div className="flex w-full min-w-0 h-26 lg:h-auto lg:flex-1">
                <UserCard user={detailedUser.identity} linkTo="osu" />
              </div>
              <div className="grid w-full min-w-0 grid-cols-1 gap-4 lg:w-auto lg:flex-[2] lg:grid-flow-col lg:auto-cols-fr [&>*]:max-w-none">
                <UserStatsCard cols={1}>
                  <StatContainer
                    stat={detailedUser.stats.bountiesWon}
                    title={`Completed ${detailedUser.stats.bountiesWon > 1 ? "Bounties" : "Bounty"}`}
                    unit="count"
                  />
                </UserStatsCard>
                <UserStatsCard cols={1}>
                  <StatContainer
                    stat={detailedUser.stats.bountyEarningsBp}
                    title={`Total Earnings`}
                    unit="bp"
                  />
                </UserStatsCard>
                {userIsPageOwner ? (
                  <UserStatsCard cols={1}>
                    <StatContainer
                      stat={detailedUser.stats.bpBalance}
                      title={`Balance`}
                      unit="bp"
                    />
                  </UserStatsCard>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex w-full place-content-end gap-4">
            {userIsPageOwner ? (
              <DailyClaim
                claimed={claimed}
                claimPending={claimPending}
                claimStatusLoading={claimStatusLoading}
                claimStatusError={claimStatusError}
                refreshClaimStatus={refreshClaimStatus}
                claimMessage={claimMessage}
                claimError={claimError}
                claimDailyReward={claimDailyReward}
              />
            ) : null}
            {userIsPageOwner ? <AuthButton /> : null}
          </div>
          <span className="w-full border-b border-border" />
          <div className="flex w-full flex-col sm:flex-row place-content-center items-center">
            <Button
              variant="textual"
              aria-pressed={view === "hunting"}
              onClick={() => setView("hunting")}
              size="md"
            >
              Hunting
            </Button>
            <span className="text-border hidden md:inline">•</span>
            <Button
              variant="textual"
              aria-pressed={view === "created"}
              onClick={() => setView("created")}
              size="md"
            >
              Created
            </Button>
            <span className="text-border hidden md:inline">•</span>
            <Button
              variant="textual"
              aria-pressed={view === "won"}
              onClick={() => setView("won")}
              size="md"
            >
              Completed
            </Button>
            <span className="text-border hidden md:inline">•</span>
            <Button
              variant="textual"
              aria-pressed={view === "activity"}
              onClick={() => setView("activity")}
              size="md"
            >
              Activity
            </Button>
          </div>
          <span className="w-full border-b border-border" />
          <div
            className={`w-full grid grid-cols-1 gap-4 ${userIsPageOwner ? "lg:grid-cols-2" : ""}`}
          >
            {content}
          </div>
        </MainSection>
      </div>
    );
  }
}
