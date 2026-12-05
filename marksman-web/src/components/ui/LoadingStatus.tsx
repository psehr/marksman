import type { ReactNode } from "react";
import LoadingSpinner from "./LoadingSpinner";
import { aes_font } from "@/lib/fonts";

/** Loading feedback with one accessible text announcement. */
export default function LoadingStatus({
  children = "Loading…",
  className = "justify-center",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <p
      role="status"
      className={`flex items-center gap-2 font-bold text-foreground-muted ${className} ${aes_font.className}`}
    >
      <LoadingSpinner />
      <span>{children}</span>
    </p>
  );
}
