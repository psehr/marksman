import type { ReactNode } from "react";

export default function RequirementRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-1 @min-[22rem]:grid-cols-[7rem_minmax(0,1fr)] @min-[22rem]:gap-3">
      <h3 className="text-sm font-semibold leading-6 text-foreground-muted">{label}</h3>
      <div className="min-w-0 leading-6">{children}</div>
    </div>
  );
}
