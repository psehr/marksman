type LoadingSpinnerProps = {
  size?: "sm" | "md" | "lg";
};

const sizes = { sm: 16, md: 18, lg: 24 };

/** Decorative spinner; provide loading text in the surrounding control or status. */
export default function LoadingSpinner({ size = "md" }: LoadingSpinnerProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={sizes[size]}
      height={sizes[size]}
      viewBox="0 0 24 24"
      fill="none"
      className="inline-block shrink-0 motion-safe:animate-spin"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
