"use client";

import { useId, useRef, useState } from "react";
import ActionIcon from "@/components/ui/ActionIcon";
import Button from "@/components/ui/Button";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";
import {
  type BountyTag,
  type BountyTagList,
  predefinedBountyTags,
  MAX_BOUNTY_TAGS,
  bountyTagSchema,
} from "@marksman/contracts";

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

export default function BountyTagPicker({
  tags,
  setTags,
  className = "w-fit",
  disabled = false,
}: {
  tags: BountyTagList;
  setTags: (tags: BountyTagList) => void;
  className?: string;
  disabled?: boolean;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const pickerId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredTags = predefinedBountyTags
    .filter((tag) => tag.name.toLowerCase().includes(normalizedSearch))
    .sort((a, b) =>
      Number(b.name.toLowerCase() === normalizedSearch) -
      Number(a.name.toLowerCase() === normalizedSearch),
    );
  const customName = search.trim();
  const matchingPredefinedTag = predefinedBountyTags.find(
    ({ name }) => name.toLowerCase() === customName.toLowerCase(),
  );
  const customTag = matchingPredefinedTag ?? { name: customName, description: null };
  const canAddCustom =
    !disabled &&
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
    <div className={`[anchor-scope:--bounty-tags-trigger] ${className}`}>
      <Button
        ref={addButton}
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled || tags.length >= MAX_BOUNTY_TAGS}
        aria-expanded={pickerOpen}
        aria-controls={pickerId}
        popoverTarget={pickerId}
        className="w-full [anchor-name:--bounty-tags-trigger]"
      >
        <div className="flex items-center gap-2 text-foreground-muted">
          <ActionIcon action="create" />
          <span>Add tag ({tags.length}/{MAX_BOUNTY_TAGS})</span>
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
            if (disabled || tags.length >= MAX_BOUNTY_TAGS) return;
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
              title={tag.description ?? undefined}
              style={{
                backgroundColor: `color-mix(in srgb, ${getBountyTagColor(tag.name)} 20%, black)`,
                color: getBountyTagColor(tag.name),
                borderColor: getBountyTagColor(tag.name),
              }}
              className="min-w-0 rounded border border-border px-2 py-1 text-center font-bold text-sm whitespace-nowrap bg-card cursor-pointer focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
              disabled={
                disabled || tags.length >= MAX_BOUNTY_TAGS ||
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
          {filteredTags.length === 0 && (
            <p className="col-span-full text-sm text-foreground-muted">No matching tags.</p>
          )}
          <button
            type="button"
            disabled={!canAddCustom}
            onClick={addCustomTag}
            className="col-span-full min-w-0 rounded border border-dashed border-border bg-card px-2 py-2 text-center text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            {matchingPredefinedTag
              ? `+ Add tag: ${matchingPredefinedTag.name}`
              : customName
              ? `+ Add custom tag: ${customName}`
              : "+ Add custom tag (type a name above)"}
          </button>
        </div>
        {customName.length > 30 && (
          <p role="alert" className="mt-2 text-sm text-danger">
            Tag names must be 30 characters or fewer.
          </p>
        )}
      </div>
    </div>
  );
}
