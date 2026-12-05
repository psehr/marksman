"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export default function SiteContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className={`flex flex-1 flex-col${pathname === "/" ? "" : " site-content"}`}>
      {children}
    </div>
  );
}
