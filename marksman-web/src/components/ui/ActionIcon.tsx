import type { ReactNode } from "react";

type Action =
  | "hunt"
  | "stop"
  | "bookmark"
  | "bookmarked"
  | "share"
  | "copy"
  | "osu"
  | "download"
  | "cancel"
  | "refresh"
  | "sign-in"
  | "sign-out"
  | "browse"
  | "rankings"
  | "wiki"
  | "completed"
  | "calendar"
  | "create"
  | "back"
  | "continue"
  | "info"
  | "economy";

/** Decorative, current-color icons for labelled action controls. */
export default function ActionIcon({ action }: { action: Action }) {
  let artwork: ReactNode;
  switch (action) {
    case "calendar":
      artwork = (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4m10-4v4M3 11h18M7 15h2m4 0h2m-8 3h2" />
        </>
      );
      break;
    case "completed":
      artwork = <><circle cx="12" cy="12" r="9" /><path d="m7 12 3 3 7-7" /></>;
      break;
    case "rankings":
      artwork = <><path d="M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 12v6m-4 3h8m-7 0v-3h6v3" /></>;
      break;
    case "wiki":
      artwork = <><path d="M12 5C9 3 6 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15" /></>;
      break;
    case "copy":
      artwork = <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V3H3v13h5" /></>;
      break;
    case "info":
      artwork = <><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none" /></>;
      break;
    case "economy":
      artwork = <><ellipse cx="9" cy="6" rx="6" ry="3" /><path d="M3 6v5c0 1.7 2.7 3 6 3m6-8v3" /><ellipse cx="15" cy="13" rx="6" ry="3" /><path d="M9 13v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" /></>;
      break;
    case "back":
      artwork = <path d="M20 12H4m7-7-7 7 7 7" />;
      break;
    case "continue":
      artwork = <path d="M4 12h16m-7-7 7 7-7 7" />;
      break;
    case "browse":
      artwork = (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 4v16m-5-8h18M11 8h6m-6 8h6" />
        </>
      );
      break;
    case "create":
      artwork = (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M7 12h10" />
        </>
      );
      break;
    case "sign-in":
      artwork = (
        <>
          <path d="M14 3h6v18h-6M3 12h12m-5-5 5 5-5 5" />
        </>
      );
      break;
    case "sign-out":
      artwork = (
        <>
          <path d="M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5" />
        </>
      );
      break;
    case "hunt":
      artwork = (
        <>
          <circle cx="12" cy="12" r="7" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
        </>
      );
      break;
    case "stop":
      artwork = (
        <rect
          x="5"
          y="5"
          width="14"
          height="14"
          rx="2"
          fill="currentColor"
          stroke="none"
        />
      );
      break;
    case "bookmark":
    case "bookmarked":
      artwork = (
        <path
          d="M6 3h12v18l-6-4-6 4V3Z"
          fill={action === "bookmarked" ? "currentColor" : "none"}
        />
      );
      break;
    case "share":
      artwork = (
        <>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m9 10 6-3m-6 7 6 3" />
        </>
      );
      break;
    case "osu":
      artwork = (
        <>
          <circle cx="12" cy="12" r="10" />
          <text
            x="12"
            y="15"
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            fontSize="9"
            fontFamily="Arial, sans-serif"
            fontWeight="bold"
          >
            osu!
          </text>
        </>
      );
      break;
    case "download":
      artwork = <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />;
      break;
    case "cancel":
      artwork = <path d="m5 5 14 14M19 5 5 19" />;
      break;
    case "refresh":
      artwork = (
        <>
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M6 6a8 8 0 0 1 13 2l1 4M4 12l1 4a8 8 0 0 0 13 2" />
        </>
      );
      break;
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="inline-block shrink-0"
    >
      {artwork}
    </svg>
  );
}
