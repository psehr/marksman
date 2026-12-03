// Icon support is separate from the selectable bounty mod contract.
const icons = {
  "EZ": { name: "Easy", file: "easy", color: "#a3cf83" },
  "NF": { name: "No Fail", file: "no-fail", color: "#a3cf83" },
  "HT": { name: "Half Time", file: "half-time", color: "#a3cf83" },
  "DC": { name: "Daycore", file: "daycore", color: "#a3cf83" },
  "HR": { name: "Hard Rock", file: "hard-rock", color: "#ed8d83" },
  "SD": { name: "Sudden Death", file: "sudden-death", color: "#ed8d83" },
  "PF": { name: "Perfect", file: "perfect", color: "#ed8d83" },
  "DT": { name: "Double Time", file: "double-time", color: "#ed8d83" },
  "NC": { name: "Nightcore", file: "nightcore", color: "#ed8d83" },
  "HD": { name: "Hidden", file: "hidden", color: "#ed8d83" },
  "TC": { name: "Traceable", file: "traceable", color: "#ed8d83" },
  "FL": { name: "Flashlight", file: "flashlight", color: "#ed8d83" },
  "BL": { name: "Blinds", file: "blinds", color: "#ed8d83" },
  "ST": { name: "Strict Tracking", file: "strict-tracking", color: "#ed8d83" },
  "AC": { name: "Accuracy Challenge", file: "accuracy-challenge", color: "#ed8d83" },
  "TP": { name: "Target Practice", file: "target-practice", color: "#b99cdb" },
  "DA": { name: "Difficulty Adjust", file: "difficulty-adjust", color: "#b99cdb" },
  "CL": { name: "Classic", file: "classic", color: "#b99cdb" },
  "RD": { name: "Random", file: "random", color: "#b99cdb" },
  "MR": { name: "Mirror", file: "mirror", color: "#b99cdb" },
  "AL": { name: "Alternate", file: "alternate", color: "#b99cdb" },
  "SG": { name: "Single Tap", file: "single-tap", color: "#b99cdb" },
  "AT": { name: "Autoplay", file: "autoplay", color: "#83bfdb" },
  "CN": { name: "Cinema", file: "cinema", color: "#83bfdb" },
  "RX": { name: "Relax", file: "relax", color: "#83bfdb" },
  "AP": { name: "Autopilot", file: "autopilot", color: "#83bfdb" },
  "SO": { name: "Spun Out", file: "spun-out", color: "#83bfdb" },
  "TR": { name: "Transform", file: "transform", color: "#e5bf75" },
  "WG": { name: "Wiggle", file: "wiggle", color: "#e5bf75" },
  "SI": { name: "Spin In", file: "spin-in", color: "#e5bf75" },
  "GR": { name: "Grow", file: "grow", color: "#e5bf75" },
  "DF": { name: "Deflate", file: "deflate", color: "#e5bf75" },
  "WU": { name: "Wind Up", file: "wind-up", color: "#e5bf75" },
  "WD": { name: "Wind Down", file: "wind-down", color: "#e5bf75" },
  "BR": { name: "Barrel Roll", file: "barrel-roll", color: "#e5bf75" },
  "AD": { name: "Approach Different", file: "approach-different", color: "#e5bf75" },
  "MU": { name: "Muted", file: "muted", color: "#e5bf75" },
  "NS": { name: "No Scope", file: "no-scope", color: "#e5bf75" },
  "MG": { name: "Magnetised", file: "magnetised", color: "#e5bf75" },
  "RP": { name: "Repel", file: "repel", color: "#e5bf75" },
  "AS": { name: "Adaptive Speed", file: "adaptive-speed", color: "#e5bf75" },
  "FR": { name: "Freeze Frame", file: "freeze-frame", color: "#e5bf75" },
  "BU": { name: "Bubbles", file: "bubbles", color: "#e5bf75" },
  "SY": { name: "Synesthesia", file: "synesthesia", color: "#e5bf75" },
  "DP": { name: "Depth", file: "depth", color: "#e5bf75" },
  "BM": { name: "Bloom", file: "bloom", color: "#e5bf75" },
  "TD": { name: "Touch Device", file: "touch-device", color: "#bebc99" },
  "SV2": { name: "Score V2", file: "score-v2", color: "#bebc99" },
  "SR": { name: "Simplified Rhythm", file: "simplified-rhythm", color: "#a3cf83" },
  "SW": { name: "Swap", file: "swap", color: "#b99cdb" },
  "CS": { name: "Constant Speed", file: "constant-speed", color: "#b99cdb" },
  "FF": { name: "Floating Fruits", file: "floating-fruits", color: "#e5bf75" },
  "MF": { name: "Moving Fast", file: "moving-fast", color: "#e5bf75" },
  "NR": { name: "No Release", file: "no-release", color: "#a3cf83" },
  "FI": { name: "Fade In", file: "fade-in", color: "#ed8d83" },
  "CO": { name: "Cover", file: "cover", color: "#ed8d83" },
  "DS": { name: "Dual Stages", file: "dual-stages", color: "#b99cdb" },
  "IN": { name: "Invert", file: "invert", color: "#b99cdb" },
  "HO": { name: "Hold Off", file: "hold-off", color: "#b99cdb" },
  "1K": { name: "One Key", file: "one-key", color: "#b99cdb" },
  "2K": { name: "Two Keys", file: "two-keys", color: "#b99cdb" },
  "3K": { name: "Three Keys", file: "three-keys", color: "#b99cdb" },
  "4K": { name: "Four Keys", file: "four-keys", color: "#b99cdb" },
  "5K": { name: "Five Keys", file: "five-keys", color: "#b99cdb" },
  "6K": { name: "Six Keys", file: "six-keys", color: "#b99cdb" },
  "7K": { name: "Seven Keys", file: "seven-keys", color: "#b99cdb" },
  "8K": { name: "Eight Keys", file: "eight-keys", color: "#b99cdb" },
  "9K": { name: "Nine Keys", file: "nine-keys", color: "#b99cdb" },
  "10K": { name: "Ten Keys", file: "ten-keys", color: "#b99cdb" },
  "NM": { name: "No mods", file: "no-mod", color: "#bebc99" },
} as const;

export type ModAcronym = keyof typeof icons | "ANY";

export function hasModIcon(acronym: string): acronym is keyof typeof icons {
  return Object.prototype.hasOwnProperty.call(icons, acronym);
}

const sizes = {
  xs: "h-5 text-xs",
  sm: "h-6 text-xs",
  md: "h-8 text-sm",
  lg: "h-10 text-base",
};

// Official osu-web SVG artwork; see public/images/mods/README.md and LICENCE.
function mask(file: string) {
  const value = `url(/images/mods/${file}.svg) center / contain no-repeat`;
  return { mask: value, WebkitMask: value };
}

type ModIconProps = {
  mod: ModAcronym;
  size?: keyof typeof sizes;
  crossed?: boolean;
  grayed?: boolean;
  className?: string;
};

/** Standalone mod badge. NM means no mods; ANY represents an unrestricted rule. */
export default function ModIcon({
  mod,
  size = "md",
  crossed = false,
  grayed = false,
  className = "",
}: ModIconProps) {
  const name = mod === "ANY" ? "Any mods" : icons[mod].name;
  const label = crossed ? `${name} forbidden` : name;
  const icon = mod === "ANY" ? undefined : icons[mod];

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`relative inline-flex aspect-120/84 shrink-0 items-center justify-center font-bold leading-none tracking-wide ${grayed ? "opacity-50" : null} ${sizes[size]} ${!icon ? "rounded-md border border-border bg-background" : ""} ${className}`}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className={`absolute inset-y-px inset-x-[1.4286px] ${crossed ? "opacity-50" : ""}`}
        >
          <span
            className="absolute inset-0"
            style={{
              ...mask("mod-icon"),
              backgroundColor: icon.color,
            }}
          />
          <span
            className="absolute inset-0"
            style={{
              ...mask(`mod-${icon.file}`),
              backgroundColor: "var(--color-surface)",
            }}
          />
        </span>
      ) : (
        <span aria-hidden="true">{mod === "ANY" ? "?" : mod}</span>
      )}
      {crossed && (
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full text-[color-mix(in_srgb,var(--color-danger)_50%,#ff2020)]"
        >
          <line
            x1="12"
            y1="88"
            x2="88"
            y2="12"
            stroke="var(--color-surface)"
            strokeWidth="4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="12"
            y1="88"
            x2="88"
            y2="12"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </span>
  );
}
