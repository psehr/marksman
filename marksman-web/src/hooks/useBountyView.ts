import { useSearchParams } from "next/navigation";

export type BountyView = "attempts" | "activity" | "funding";

export function parseBountyView(value: string | null): BountyView {
  return value === "funding" || value === "activity" ? value : "attempts";
}

export function getBountyViewUrl(currentUrl: string, view: BountyView): URL {
  const url = new URL(currentUrl);
  if (view === "attempts") url.searchParams.delete("view");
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
