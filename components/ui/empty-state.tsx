import type { ReactNode } from "react";

// A designed empty state: one illustration, one line of copy, one clear CTA
// (spec §7 restraint — a single primary action, no clutter). `action` is the
// call-to-action node so the caller wires the real add-item control in.
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-6 py-24 text-center">
      {icon ? (
        <div
          aria-hidden="true"
          className="flex h-20 w-20 items-center justify-center rounded-full border border-border-ink bg-surface-elevated text-accent"
        >
          {icon}
        </div>
      ) : null}
      <div className="flex max-w-xs flex-col gap-2">
        <h2 className="font-display text-h2 italic text-text-primary">{title}</h2>
        {/* The handwritten aside — the one place Caveat lives (restyle spec §3.5). */}
        <p className="-rotate-2 font-hand text-[1.35rem] leading-snug text-annotation">{description}</p>
      </div>
      {action}
    </div>
  );
}
