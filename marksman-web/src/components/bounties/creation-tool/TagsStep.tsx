import ActionIcon from "@/components/ui/ActionIcon";
import Button from "@/components/ui/Button";
import { BadgeLabel } from "@/components/ui/BadgeLabel";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";
import {
  type BountyTag,
  type BountyTagList,
  predefinedBountyTags,
  MAX_BOUNTY_TAGS,
  bountyTagSchema,
} from "@marksman/contracts";
import { useId, useRef, useState } from "react";

function addTag(
  tag: BountyTag,
  tags: BountyTagList,
  setTags: (tags: BountyTagList) => void,
) {
  if (tags.length >= MAX_BOUNTY_TAGS) return;
  if (tags.some(({ name }) => name.toLowerCase() === tag.name.toLowerCase()))
    return;

  setTags([...tags, tag]);
}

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
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const pickerId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const filteredTags = predefinedBountyTags.filter((tag) =>
    tag.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const customName = search.trim();
  const customTag = predefinedBountyTags.find(
    ({ name }) => name.toLowerCase() === customName.toLowerCase(),
  ) ?? { name: customName, description: null };
  const canAddCustom =
    tags.length < MAX_BOUNTY_TAGS &&
    bountyTagSchema.safeParse(customTag).success &&
    !tags.some(({ name }) => name.toLowerCase() === customName.toLowerCase());

  function addCustomTag() {
    if (!canAddCustom) return;
    addTag(customTag, tags, setTags);
    closePicker();
  }

  function closePicker() {
    picker.current?.hidePopover();
    setPickerOpen(false);
    addButton.current?.focus();
  }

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
        {tags.map((tag) => (
          <div className="flex items-center" key={tag.name}>
            <BadgeLabel
              label={tag.description ?? ""}
              text={tag.name}
              color="accent"
              style={{
                backgroundColor: "var(--color-card)",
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
      <Button
        ref={addButton}
        type="button"
        size="sm"
        variant="outline"
        disabled={tags.length >= MAX_BOUNTY_TAGS}
        aria-expanded={pickerOpen}
        aria-controls={pickerId}
        popoverTarget={pickerId}
        className="w-fit [anchor-name:--bounty-tags-trigger]"
      >
        <div className="flex items-center gap-2 text-foreground-muted">
          <ActionIcon action="create" />
          <span>Add tag</span>
        </div>
      </Button>
      <div
        ref={picker}
        id={pickerId}
        popover="auto"
        role="group"
        aria-label="Predefined tags"
        onToggle={(event) => {
          const open = event.newState === "open";
          setPickerOpen(open);
          if (open) searchInput.current?.focus();
        }}
        className="m-0 mt-2 w-[32rem] max-w-[calc(100vw-2rem)] max-h-[min(24rem,60vh)] overflow-y-auto rounded border border-border bg-surface p-3 text-foreground shadow-lg shadow-black/30 [position-anchor:--bounty-tags-trigger] [inset:auto] [top:anchor(bottom)] [right:anchor(right)] [position-try-fallbacks:flip-block,flip-inline]"
      >
        <input
          ref={searchInput}
          type="search"
          aria-label="Search tags"
          placeholder="Search tags…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (tags.length >= MAX_BOUNTY_TAGS) return;
            const firstChoice = filteredTags.find(
              (tag) =>
                !tags.some(
                  ({ name }) => name.toLowerCase() === tag.name.toLowerCase(),
                ),
            );
            if (firstChoice) {
              addTag(firstChoice, tags, setTags);
              closePicker();
            } else {
              addCustomTag();
            }
          }}
          className="mb-3 w-full rounded border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-accent"
        />
        <div className="grid grid-cols-2 min-[560px]:grid-cols-3 gap-2">
          {filteredTags.map((tag) => (
            <button
              key={tag.name}
              type="button"
              title={tag.description}
              style={{
                color: getBountyTagColor(tag.name),
                borderColor: getBountyTagColor(tag.name),
              }}
              className="min-w-0 rounded border border-border px-2 py-1 text-center font-bold text-sm whitespace-nowrap bg-card cursor-pointer focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
              disabled={
                tags.length >= MAX_BOUNTY_TAGS ||
                tags.some(
                  ({ name }) => name.toLowerCase() === tag.name.toLowerCase(),
                )
              }
              onClick={() => {
                addTag(tag, tags, setTags);
                closePicker();
              }}
            >
              {tag.name}
            </button>
          ))}
          <button
            type="button"
            disabled={!canAddCustom}
            onClick={addCustomTag}
            className="col-span-full min-w-0 rounded border border-dashed border-border bg-card px-2 py-2 text-center text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {customName
              ? `+ Add custom tag: ${customName}`
              : "+ Add custom tag (type a name above)"}
          </button>
        </div>
        {customName.length > 30 && (
          <p role="alert" className="mt-2 text-sm text-danger">
            Tag names must be 30 characters or fewer.
          </p>
        )}
        {filteredTags.length === 0 && (
          <p className="text-sm text-foreground-muted">No matching tags.</p>
        )}
      </div>
    </div>
  );
}
