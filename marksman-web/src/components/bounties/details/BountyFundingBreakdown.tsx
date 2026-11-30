"use client";

import { useBountyFundingBreakdown } from "@/hooks/useBountyFundingBreakdown";
import Button from "@/components/ui/Button";
import BPIcon from "@/components/economy/BPIcon";
import Image from "next/image";
import { aes_font } from "@/lib/fonts";

export default function BountyFundingBreakdown({
  bountyId,
  rewardBp,
}: {
  bountyId: string;
  rewardBp: number;
}) {
  const { funders, status, retry } = useBountyFundingBreakdown(
    bountyId,
    rewardBp,
  );

  if (status === "loading") return <p>Loading funding...</p>;

  if (status === "errored") {
    return (
      <div role="alert">
        <p>Could not load funding.</p>
        <Button onClick={retry}>Retry</Button>
      </div>
    );
  }

  if (!funders.length) return <p>No funding recorded.</p>;

  return (
    <div className="flex flex-col w-full min-w-0 gap-2">
      <p className="text-xs italic w-full text-center text-foreground-muted">
        List of the players that funded this bounty, with their cumulated
        contributions
      </p>
      <ul>
        {funders.map(({ user, amountBp }) => (
          <li key={user.id} className="py-2">
            <div className="flex w-full h-20">
              <a
                href={`/users/${user.id}`}
                aria-label={`${user.username}'s Marksman profile`}
                className="flex w-full min-w-0 wrap-anywhere text-xl focus-visible:outline-2 focus-visible:outline-accent rounded"
              >
                <div className="relative isolate overflow-hidden flex size-full place-content-between bg-card-darker rounded border border-border hover:border-accent  transition-colors px-4 gap-4">
                  {user.coverUrl && (
                    <Image
                      src={user.coverUrl}
                      alt=""
                      fill
                      sizes="(max-width: 1023px) 100vw, 256px"
                      className="-z-10 object-cover opacity-30"
                    />
                  )}
                  <div className="flex h-full items-center place-content-center">
                    <Image
                      src={`https://a.ppy.sh/${user.osuUserId}`}
                      alt=""
                      width={96}
                      height={96}
                      className="size-12 shrink-0 rounded-2xl object-cover"
                    />
                  </div>
                  <div className="gap-2 flex h-full items-center min-w-0 flex-1">
                    <p
                      className={`${aes_font.className} text-accent font-bold min-w-0`}
                    >
                      {user.username}
                    </p>
                    {user.countryCode && (
                      <Image
                        src={`https://flagcdn.com/w160/${user.countryCode.toLowerCase()}.png`}
                        alt={user.countryName ?? user.countryCode}
                        title={user.countryName ?? user.countryCode}
                        width={36}
                        height={18}
                        className="h-4.5 w-auto shrink-0 object-contain"
                      />
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-accent text-2xl font-bold">
                    {amountBp.toLocaleString()}
                    <BPIcon size="sm" />
                  </span>
                </div>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
