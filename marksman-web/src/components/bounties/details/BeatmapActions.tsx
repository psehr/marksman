import CopyText from "@/components/ui/CopyText";
import ActionIcon from "@/components/ui/ActionIcon";
import type { ExtendedBounty } from "@marksman/contracts";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import { getBeatmapDownloadUrl } from "@/lib/beatmap-links";

export default function BeatmapActions({ bounty }: { bounty: ExtendedBounty }) {
  const downloadUrl = getBeatmapDownloadUrl(bounty.beatmap);
  return (
    <div className="col-span-full grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
      <ButtonLink
        size="lg"
        variant="primary"
        href={`osu://b/${bounty.goal.beatmapId}`}
      >
        <ActionIcon action="osu" />
        Open in osu!
      </ButtonLink>
      {downloadUrl ? (
        <ButtonLink
          size="lg"
          variant="primary"
          href={downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ActionIcon action="download" />
          Download on osu!
        </ButtonLink>
      ) : (
        <Button
          size="lg"
          variant="primary"
          disabled
          title="Beatmap set information is unavailable."
        >
          <ActionIcon action="download" />
          Download on osu!
        </Button>
      )}

      <CopyText
        key={bounty.goal.beatmapId}
        text={String(bounty.goal.beatmapId)}
        label="Copy Beatmap ID"
        icon="copy"
        copiedMessage="Beatmap ID copied!"
        errorMessage="Could not copy the beatmap ID. You can copy it below."
        fallbackLabel="Beatmap ID"
        size="lg"
        variant="primary"
      />
    </div>
  );
}
