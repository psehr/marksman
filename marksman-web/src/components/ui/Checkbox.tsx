import type { ComponentProps } from "react";

export default function Checkbox({
  className = "",
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      {...props}
      type="checkbox"
      className={`marksman-checkbox size-4 shrink-0 appearance-none rounded-xs border border-border bg-background align-middle checked:border-accent checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
}
