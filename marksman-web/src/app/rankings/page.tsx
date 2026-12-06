"use client";

import BPIcon from "@/components/economy/BPIcon";
import ActionIcon from "@/components/ui/ActionIcon";
import Button from "@/components/ui/Button";
import LoadingStatus from "@/components/ui/LoadingStatus";
import { PageSelector } from "@/components/users/PageSelector";
import { useRankings } from "@/hooks/useRankings";
import { aes_font } from "@/lib/fonts";
import { RankingsType } from "@marksman/contracts";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";

export default function RankingsPage() {
  const [type, setType] = useState<RankingsType>("hunters");
  const [page, setPage] = useState(1);

  const rankings = useRankings(type, page);

  const router = useRouter();
  const isLoading = rankings.queryStatus === "loading";
  const displayedType = rankings.displayedType;

  return (
    <div className="w-full flex-1 py-12 px-4 gap-8 flex flex-col items-center">
      <div className="flex flex-col w-full max-w-6xl">
        <h1 className="sr-only">Rankings</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button
            className="bg-surface hover:bg-surface-raised aria-pressed:outline aria-pressed:outline-accent"
            variant="textual"
            aria-pressed={type === "hunters"}
            onClick={() => {
              setType("hunters");
              setPage(1);
            }}
          >
            <ActionIcon action="hunt" />
            Hunter Rankings
          </Button>
          <Button
            className="bg-surface hover:bg-surface-raised aria-pressed:outline aria-pressed:outline-accent"
            variant="textual"
            aria-pressed={type === "funders"}
            onClick={() => {
              setType("funders");
              setPage(1);
            }}
          >
            <ActionIcon action="create" />
            Creator Rankings
          </Button>
        </div>
      </div>
      {rankings.queryStatus === "errored" ? (
        <>
          <span>Error while fetching rankings</span>
          <Button variant="textual" onClick={rankings.refreshRankings}>
            Retry
          </Button>
        </>
      ) : null}
      {rankings.queryStatus === "complete" && rankings.entries.length === 0 && (
        <p>No rankings yet.</p>
      )}
      {(isLoading || rankings.entries.length > 0) && (
        <div className="flex w-full max-w-6xl place-content-center">
          <div
            className="relative w-full bg-surface rounded px-4 py-2 shadow-lg shadow-black/30 overflow-x-auto min-w-0"
            aria-busy={isLoading}
          >
            <table className="w-full text-foreground-muted border-separate border-spacing-x-0 border-spacing-y-1">
              <caption className="sr-only">
                {displayedType === "hunters"
                  ? "Hunter Rankings"
                  : "Creator Rankings"}
              </caption>
              <thead>
                <tr className="text-right text-xs sm:text-lg">
                  <th scope="col" className="pl-2">
                    <span className="sr-only">Rank</span>
                  </th>
                  <th scope="col">
                    <span className="sr-only">
                      {displayedType === "hunters" ? "Hunter" : "Creator"}
                    </span>
                  </th>
                  <th scope="col" className="w-24 px-2 py-2 sm:w-56">
                    {displayedType === "hunters" ? (
                      <span className="inline-flex items-center justify-end gap-1">
                        <span className="shrink-0">
                          <ActionIcon action="completed" />
                        </span>
                        <span>Completed Bounties</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-end gap-1">
                        <span className="shrink-0">
                          <ActionIcon action="completed" />
                        </span>
                        <span>Successful Bounties</span>
                      </span>
                    )}
                  </th>
                  <th
                    scope="col"
                    className="w-28 px-2 py-2 text-accent sm:w-56"
                  >
                    {displayedType === "hunters" ? (
                      <span className="inline-flex items-center gap-1">
                        <span className="shrink-0">
                          <ActionIcon action="economy" />
                        </span>
                        <span className="max-w-min sm:max-w-none">
                          Total Earnings
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span className="shrink-0">
                          <ActionIcon action="economy" />
                        </span>
                        <span className="max-w-min sm:max-w-none">
                          Total Contributions
                        </span>
                      </span>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading && rankings.entries.length === 0 && (
                  <tr>
                    <td colSpan={4} className="h-40">
                      <LoadingStatus>Loading rankings</LoadingStatus>
                    </td>
                  </tr>
                )}
                {rankings.entries.map((row) => {
                  return (
                    <tr
                      key={row.user.id}
                      className={`${aes_font.className} group text-xl cursor-pointer`}
                      onClick={() => router.push(`/users/${row.user.id}`)}
                    >
                      <td className="pl-2 pr-2 whitespace-nowrap rounded-l-lg bg-surface-raised group-hover:bg-surface-hover group-focus-within:bg-surface-hover">
                        #{row.rank.toLocaleString()}
                      </td>
                      <td className="text-foreground font-bold underline py-1 pr-2 whitespace-nowrap bg-surface-raised group-hover:bg-surface-hover group-focus-within:bg-surface-hover">
                        <div className="flex gap-2 items-center">
                          {row.user.countryCode && (
                            <Image
                              src={`https://flagcdn.com/w160/${row.user.countryCode.toLowerCase()}.png`}
                              alt={row.user.countryName ?? row.user.countryCode}
                              title={
                                row.user.countryName ?? row.user.countryCode
                              }
                              width={36}
                              height={18}
                              className="h-4.5 w-auto shrink-0 object-contain"
                            />
                          )}
                          <div className="flex flex-col z-10 h-full items-center place-content-center">
                            <Image
                              src={`https://a.ppy.sh/${row.user.osuUserId}`}
                              alt=""
                              width={96}
                              height={96}
                              className="size-4.5 shrink-0 rounded object-cover"
                            />
                          </div>
                          <Link
                            href={`/users/${row.user.id}`}
                            onClick={(event: MouseEvent<HTMLAnchorElement>) =>
                              event.stopPropagation()
                            }
                          >
                            {row.user.username}
                          </Link>
                        </div>
                      </td>
                      <td className="px-2 font-bold text-right bg-surface-raised group-hover:bg-surface-hover group-focus-within:bg-surface-hover">
                        {row.completedCount.toLocaleString()}
                      </td>
                      <td className="text-accent font-bold px-2 rounded-r-lg bg-surface-raised group-hover:bg-surface-hover group-focus-within:bg-surface-hover">
                        <div className="flex place-content-end items-center gap-1 whitespace-nowrap">
                          {row.totalBp.toLocaleString()}
                          <BPIcon size="sm" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {isLoading && rankings.entries.length > 0 && (
              <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
                <LoadingStatus>Loading rankings</LoadingStatus>
              </div>
            )}
          </div>
        </div>
      )}
      {rankings.hasData && (
        <fieldset disabled={isLoading} className="mt-auto w-full min-w-0">
          <PageSelector
            entriesLength={rankings.entries.length}
            total={rankings.totalCount}
            pageSize={rankings.pageSize}
            selectedPage={rankings.displayedPage}
            setSelectedPage={setPage}
          />
        </fieldset>
      )}
    </div>
  );
}
