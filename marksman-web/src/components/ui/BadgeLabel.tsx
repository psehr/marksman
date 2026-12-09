const colors = {
  primary: "border-border text-foreground-muted",
  danger: "border-danger text-danger",
  accent: "border-accent text-accent",
  info: "border-info text-info",
  success: "border-success text-success",
};

export type BadgeLabelColor = keyof typeof colors;

export function BadgeLabel({
  label,
  text,
  color = "primary",
  shape = "pill",
  className,
  style,
}: {
  label: string;
  text: React.ReactNode;
  color?: BadgeLabelColor;
  shape?: "pill" | "square";
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      title={label}
      style={style}
      className={`${colors[color]} ${shape === "pill" ? "rounded-full" : "rounded-xs"} bg-surface relative inline-flex h-6 min-w-8 shrink-0 items-center justify-center border px-2 text-xs leading-none font-bold tracking-wide ${className}`}
    >
      {text}
    </span>
  );
}
