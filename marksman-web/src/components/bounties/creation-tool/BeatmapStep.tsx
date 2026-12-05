import Button from "@/components/ui/Button";
import LoadingStatus from "@/components/ui/LoadingStatus";
import type { BeatmapStepProps } from "./creation-tool.types";
import { BeatmapCard } from "@/components/beatmaps/BeatmapCard";
import { osuBeatmapMetadatatoBountyBeatmapMetadata } from "@marksman/contracts";
import { aes_font } from "@/lib/fonts";

export default function BeatmapStep({ props }: { props: BeatmapStepProps }) {
  const beatmapMetadata = props.beatmapMetadata
    ? osuBeatmapMetadatatoBountyBeatmapMetadata(props.beatmapMetadata)
    : undefined;

  let statusNotice;

  if (props.beatmapValidity.status === "valid") {
    statusNotice = (
      <>
        <p>
          Game mode is{" "}
          <span className="font-bold text-success">osu!standard</span>. ✅
        </p>
        <p>
          Beatmap status is{" "}
          <span className="font-bold text-success">
            {beatmapMetadata?.stats.status}
          </span>
          . ✅
        </p>
      </>
    );
  } else if (
    props.beatmapLookupStatus === "error" ||
    props.beatmapLookupStatus === "success"
  ) {
    statusNotice = (
      <>
        {props.beatmapValidity.reasons.map((reason) => (
          <p className="text-danger font-bold" role="alert" key={reason}>
            {reason} ❌
          </p>
        ))}
      </>
    );
  }

  return (
    <div className="flex flex-col items-center place-content-center gap-4 h-full w-full">
      {props.beatmapLookupStatus === "idle" ? (
        <p
          className={`text-center text-sm text-foreground-muted/50 font-bold ${aes_font.className}`}
        >
          [ Try selecting a beatmap first. ]
        </p>
      ) : null}
      {beatmapMetadata ? (
        <div className="flex flex-col gap-2 w-full min-w-0">
          <BeatmapCard beatmapMetadata={beatmapMetadata} />
          <div className="flex flex-col text-foreground-muted text-xs gap-1">
            {statusNotice}
          </div>
        </div>
      ) : null}

      {props.beatmapLookupStatus === "loading" ? (
        <LoadingStatus>Looking up beatmap...</LoadingStatus>
      ) : null}
      {props.beatmapLookupError ? (
        <div className="flex flex-col gap-2 text-xs">
          <Button onClick={props.retryLookup}>Retry</Button>
          <p className="text-danger font-bold" role="alert">
            {props.beatmapLookupError}
          </p>
        </div>
      ) : null}
    </div>
  );
}
