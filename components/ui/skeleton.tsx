// A single shimmering placeholder block. Used for the wardrobe grid's initial
// load. Purely presentational; the shimmer + reduced-motion handling live in
// the `.dw-shimmer` class (app/globals.css).
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`dw-shimmer rounded-md bg-surface-elevated ${className}`}
    />
  );
}
