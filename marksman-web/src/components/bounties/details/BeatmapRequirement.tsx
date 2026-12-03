import type { ExtendedBounty } from "@marksman/contracts";
import { BeatmapCard } from "@/components/beatmaps/BeatmapCard";

export default function BeatmapRequirement({
  bounty,
}: {
  bounty: ExtendedBounty;
}) {
  return bounty.beatmap ? (
    <BeatmapCard beatmapMetadata={bounty.beatmap} />
  ) : null;
}
