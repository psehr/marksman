import type { BountyTagList } from "@marksman/contracts";
import { base_font } from "@/lib/fonts";
import { BadgeLabel } from "@/components/ui/BadgeLabel";
import { getBountyTagColor } from "@/lib/bounty-tag-colors";

export default function BountyTags({ tags }: { tags: BountyTagList }) {
  if (tags.length === 0) return null;

  return (
    <section aria-label="Bounty tags" className="min-w-0 rounded shadow-lg shadow-black/30 bg-surface px-3 py-3 text-left">
      <h2 className={`${base_font.className} mb-3 border-b border-border/50 pb-2 text-xs font-semibold text-foreground-muted`}>
        Tags
      </h2>
      <ul className="flex min-w-0 flex-col gap-2">
        {tags.map((tag) => (
          <li key={tag.name} className="min-w-0 w-full">
            <BadgeLabel
              text={tag.name}
              label={tag.description ?? ""}
              style={{
                width: "100%",
                backgroundColor: "var(--color-card)",
                color: getBountyTagColor(tag.name),
                borderColor: getBountyTagColor(tag.name),
                height: "auto",
                minHeight: "1.5rem",
                minWidth: 0,
                maxWidth: "100%",
                overflowWrap: "anywhere",
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
