"use client";

import { useBountyTagEditing } from "@/hooks/useBountyTagEditing";
import { type BountyTagList } from "@marksman/contracts";
import { base_font } from "@/lib/fonts";
import { BadgeLabel } from "@/components/ui/BadgeLabel";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";
import Checkbox from "@/components/ui/Checkbox";
import BountyTagPicker from "../BountyTagPicker";

export default function BountyTags({
  bountyId,
  tags,
  refresh,
  canEdit = false,
}: {
  bountyId: string;
  tags: BountyTagList;
  refresh: () => Promise<void>;
  canEdit?: boolean;
}) {
  const { editing, draftTags, pending, error, toggleEditing, saveTags } =
    useBountyTagEditing(bountyId, tags, refresh);
  const isEditing = canEdit && editing;
  const visibleTags = isEditing ? draftTags : tags;

  if (tags.length === 0 && !canEdit) return null;

  return (
    <section
      aria-label="User tags"
      className="flex min-w-0 flex-col rounded shadow-lg shadow-black/30 bg-surface px-3 py-3 text-left"
    >
      <h2
        className={`${base_font.className} mb-3 border-b border-border/50 pb-2 text-xs font-semibold text-foreground-muted`}
      >
        User tags
      </h2>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {[...visibleTags].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })).map((tag) => (
          <li
            key={tag.name}
            className="flex min-w-0 max-w-full items-center gap-1"
          >
            <div className="min-w-0 flex-1">
              <BadgeLabel
                text={tag.name}
                label={tag.description ?? ""}
                style={{
                  width: "100%",
                  backgroundColor: `color-mix(in srgb, ${getBountyTagColor(tag.name)} 20%, black)`,
                  color: getBountyTagColor(tag.name),
                  borderColor: getBountyTagColor(tag.name),
                  height: "auto",
                  minHeight: "1.5rem",
                  minWidth: 0,
                  maxWidth: "100%",
                  overflowWrap: "anywhere",
                }}
              />
            </div>
            {isEditing && (
              <button
                type="button"
                aria-label={`Remove ${tag.name}`}
                className="shrink-0 cursor-pointer rounded px-1 text-sm font-bold text-foreground-muted hover:text-danger focus-visible:outline-2 focus-visible:outline-accent"
                disabled={pending}
                onClick={() => void saveTags(
                  draftTags.filter((candidate) => candidate.name !== tag.name),
                )}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-2 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground-muted">
            <Checkbox
              checked={isEditing}
              disabled={pending}
              onChange={(event) => toggleEditing(event.target.checked)}
            />
            Edit tags
          </label>
          {isEditing && (
            <BountyTagPicker
              tags={draftTags}
              setTags={(next) => void saveTags(next)}
              disabled={pending}
              className="ml-auto w-fit"
            />
          )}
        </div>
      )}
      {pending && <p role="status" className="mt-2 text-xs text-foreground-muted">Saving tags…</p>}
      {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
    </section>
  );
}
