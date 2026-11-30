import { useSearchParams } from "next/navigation";

export type BountyView = "activity" | "funding" | "comments";

export function parseBountyView(value: string | null): BountyView {
  return value === "funding" || value === "comments" ? value : "activity";
}

export function getBountyViewUrl(currentUrl: string, view: BountyView): URL {
  const url = new URL(currentUrl);
  if (view === "activity") url.searchParams.delete("view");
  else url.searchParams.set("view", view);
  return url;
}

export function useBountyView() {
  const searchParams = useSearchParams();
  const view = parseBountyView(searchParams.get("view"));

  function setView(nextView: BountyView) {
    const url = getBountyViewUrl(window.location.href, nextView);
    if (url.href !== window.location.href) {
      window.history.pushState(null, "", url);
    }
  }

  return { view, setView };
}
