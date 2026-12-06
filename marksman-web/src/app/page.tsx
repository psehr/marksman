import ButtonLink from "@/components/ui/ButtonLink";
import { InfoSection } from "@/components/ui/InfoSection";
import MarksmanLogo from "@/components/ui/MarksmanLogo";
import { aes_font } from "@/lib/fonts";
import Link from "next/link";
import ActionIcon from "@/components/ui/ActionIcon";

export default function Home() {
  return (
    <main className="flex flex-col items-center py-12 sm:py-24 gap-12 px-4">
      <div className="flex flex-col items-center gap-2 sm:gap-8 p-6 sm:p-12 text-center shadow-lg shadow-black/30 rounded w-full max-w-2xl bg-surface">
        <h1>
          <MarksmanLogo size="lg" />
        </h1>
        <div
          className={`text-foreground-muted max-w-lg text-lg sm:text-lg font-bold ${aes_font.className}`}
        >
          <p>Create and complete osu! bounties.</p>
          <p>Hunt user-made challenges and earn Bounty Points.</p>
          <p>Compete against other hunters in the rankings.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-8 items-center">
          <div className="text-foreground-muted flex flex-col gap-2">
            <p>Start hunting now</p>
            <ButtonLink href="/bounties" size="lg" variant="accent">
              <ActionIcon action="browse" />
              Browse bounties
            </ButtonLink>
          </div>
          <p className="text-xl font-bold text-foreground-muted">or...</p>
          <div className="text-foreground-muted flex flex-col gap-2">
            <p>Fund a new challenge</p>
            <ButtonLink
              href="/bounties/creation-tool"
              size="lg"
              variant="accent"
            >
              <ActionIcon action="create" />
              Create a bounty
            </ButtonLink>
          </div>
        </div>
        <Link href="/wiki" className="inline-flex items-center gap-2 text-foreground-muted text-xs underline">
          <ActionIcon action="info" />
          How does it work?
        </Link>
      </div>
      <InfoSection title="Disclaimer ⚠️" appearance="shadow" className="w-full max-w-lg text-sm">
        <p>This project is currently in alpha-state.</p>
        <p>Expect game-breaking bugs and potential resets.</p>
        <p className="font-bold text-foreground">Have fun!</p>
      </InfoSection>
    </main>
  );
}
