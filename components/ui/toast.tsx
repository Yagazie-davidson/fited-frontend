"use client";

import { useEffect } from "react";

// A single transient toast, primarily the 10s soft-delete undo affordance.
// Auto-dismisses after `durationMs`; the optional action (Undo) fires the
// caller's handler and then dismisses. Announced via role="status" so screen
// readers hear it without stealing focus.
export interface ToastProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({ message, actionLabel, onAction, onDismiss, durationMs = 10_000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, onDismiss]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className="dw-fade-in pointer-events-auto flex items-center gap-4 rounded-lg border border-border-hairline bg-surface-elevated/90 px-4 py-3 shadow-lg backdrop-blur-md"
      >
        <span className="text-small text-text-primary">{message}</span>
        {actionLabel && (
          <button
            type="button"
            onClick={() => {
              onAction?.();
              onDismiss();
            }}
            className="text-small font-semibold text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
