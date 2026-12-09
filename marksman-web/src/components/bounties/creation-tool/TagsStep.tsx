import { BadgeLabel } from "@/components/ui/BadgeLabel";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";
import { MAX_BOUNTY_TAGS, type BountyTagList } from "@marksman/contracts";
import BountyTagPicker from "../BountyTagPicker";

function removeTag(
  tagName: string,
  tags: BountyTagList,
  setTags: (tags: BountyTagList) => void,
) {
  setTags(tags.filter((tag) => tag.name !== tagName));
}

export default function TagsStep({
  tags,
  setTags,
}: {
  tags: BountyTagList;
  setTags: (tags: BountyTagList) => void;
}) {
  return (
    <div className="flex w-full flex-col gap-4 items-end text-end">
      <div className="flex w-full gap-2 items-center place-content-between">
        <p className="text-foreground-muted text-xs">
          To better describe your bounty, you can add tags to it.
        </p>
        <p className="text-foreground-muted font-bold" aria-live="polite">
          Selected tags ({tags.length}/{MAX_BOUNTY_TAGS}):
        </p>
      </div>
      <div className="flex flex-wrap w-full items-center place-content-end gap-2">
        {tags.length === 0 ? (
          <span className="text-foreground-muted">[ None ]</span>
        ) : null}
        {[...tags].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })).map((tag) => (
          <div className="flex items-center" key={tag.name}>
            <BadgeLabel
              label={tag.description ?? ""}
              text={tag.name}
              color="accent"
              style={{
                backgroundColor: `color-mix(in srgb, ${getBountyTagColor(tag.name)} 20%, black)`,
                color: getBountyTagColor(tag.name),
                borderColor: getBountyTagColor(tag.name),
              }}
            />
            <button
              type="button"
              aria-label={`Remove ${tag.name}`}
              className="font-bold cursor-pointer rounded px-2 focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => removeTag(tag.name, tags, setTags)}
            >
              x
            </button>
          </div>
        ))}
      </div>
      <BountyTagPicker tags={tags} setTags={setTags} />
    </div>
  );
}
