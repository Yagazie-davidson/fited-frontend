// Hand-drawn ballpoint underline for editorial section headers (restyle spec
// §2.3). Decorative only — always aria-hidden.
export function DoodleUnderline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 8"
      width="120"
      height="8"
      aria-hidden="true"
      className={className ?? ""}
    >
      <path
        d="M2 5 C 20 2, 40 7, 60 4 S 100 3, 118 5"
        fill="none"
        stroke="var(--color-annotation)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
