import { aes_font } from "@/lib/fonts";

export function InfoSection({
  title,
  children,
  className,
  contentClassName,
  titleClassName,
  appearance = "bordered",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  titleClassName?: string;
  appearance?: "bordered" | "shadow";
}) {
  return (
    <section
      className={`flex flex-col rounded ${appearance === "shadow" ? "shadow-lg shadow-black/30" : "border border-border"} bg-surface text-center ${className}`}
    >
      <h1
        className={`${aes_font.className} text-foreground-muted bg-linear-to-br from-transparent to-background rounded-t px-4 p-2 font-bold text-lg text-right border-b border-dashed border-border ${titleClassName}`}
      >
        {title}
      </h1>
      <div
        className={
          contentClassName ??
          "mx-4 m-2 h-full flex flex-col place-content-center items-center text-foreground-muted"
        }
      >
        {children}
      </div>
    </section>
  );
}
