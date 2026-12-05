"use client";

import LoadingStatus from "@/components/ui/LoadingStatus";
import ActionIcon from "@/components/ui/ActionIcon";

import type { ExtendedBounty } from "@marksman/contracts";
import { useAuth } from "../../auth/AuthProvider";
import ButtonLink from "@/components/ui/ButtonLink";
import BountyHunt from "@/components/hunts/BountyHunt";
import { useBountyActions } from "@/hooks/useBountyActions";
import HuntControls from "@/components/hunts/HuntControls";
import type { ReactNode } from "react";
import BeatmapActions from "./BeatmapActions";
import ShareBounty from "./ShareBounty";
import BountyStatusDescriptor from "./BountyStatusDescriptor";
import CancelBountyAction from "./CancelBountyAction";

export type AvailableActions = {
  canCancel: boolean;
  canHunt: boolean;
};

type Props = {
  bounty: ExtendedBounty;
  refresh: () => void;
  refreshEngagement: () => Promise<void>;
  availableActions: AvailableActions;
  isAuthenticated: boolean;
  fundingAction: ReactNode;
};

function ConnectedActions({
  bounty,
  refresh,
  refreshEngagement,
  availableActions,
  fundingAction,
}: Props) {
  const { user, refreshUser } = useAuth();
  const { cancel } = useBountyActions(
    bounty.id,
    bounty.engagement.isBookmarkedByCurrentUser === true,
    async () => {
      refresh();
      await refreshUser();
    },
    refreshEngagement,
  );
  const { canCancel, canHunt } = availableActions;

  function renderActions(huntControls?: ReactNode) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 items-start gap-4">
        {huntControls}
        {canCancel && <CancelBountyAction cancel={cancel} />}
        <BeatmapActions bounty={bounty} />

        {fundingAction}
        <div className={!fundingAction ? "col-span-full" : "col-span-1"}>
          <ShareBounty key={bounty.id} bountyId={bounty.id} />
        </div>
      </div>
    );
  }

  return canHunt ? (
    <BountyHunt bounty={bounty}>
      {(controls) => (
        <>
          {controls.ready && !controls.loading ? (
            <BountyStatusDescriptor
              bounty={bounty}
              osuUserId={user?.identity.osuUserId}
              isHunting={controls.isHunting}
            />
          ) : null}
          {renderActions(<HuntControls {...controls} />)}
        </>
      )}
    </BountyHunt>
  ) : (
    <>
      <BountyStatusDescriptor
        bounty={bounty}
        osuUserId={user?.identity.osuUserId}
        isHunting={false}
      />
      {renderActions()}
    </>
  );
}

export default function BountyActions(props: Props) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingStatus>Loading actions...</LoadingStatus>;
  if (!props.isAuthenticated || !user) {
    return (
      <>
        {props.bounty.status !== "open" ? (
          <BountyStatusDescriptor bounty={props.bounty} isHunting={false} />
        ) : null}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ButtonLink
            size="lg"
            variant="accent"
            href={`${process.env.NEXT_PUBLIC_API_URL}/auth/osu`}
          >
            <ActionIcon action="sign-in" />
            Log in with osu! to interact
          </ButtonLink>
          <ShareBounty key={props.bounty.id} bountyId={props.bounty.id} />
          <BeatmapActions bounty={props.bounty} />
        </div>
      </>
    );
  }
  return (
    <ConnectedActions
      key={`${user.identity.id}:${props.bounty.id}`}
      {...props}
    />
  );
}
