"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Toast } from "@/components/ui/toast";
import { reprocessItem } from "@/lib/wardrobe-api";
import type { ClothingItem } from "@/lib/wardrobe-types";
import { wardrobeKeys } from "./queries";

// Items uploaded while BG_REMOVAL_ENABLED was off are READY with no cutout.
// This banner (spec §4.3) offers a one-tap backfill: sequentially reprocess
// them, then let the grid's existing 2s PROCESSING polling and shimmer take
// over. Gated by NEXT_PUBLIC_CUTOUTS_ENABLED — the web can't read the API's
// flag, so the two must be flipped together at deploy time.

export const BACKFILL_DISMISS_KEY = "dw:cutout-backfill-dismissed:v1";

/** READY, cutout-less, live items — the backfill candidates. */
export function itemsNeedingCutouts(items: ClothingItem[]): ClothingItem[] {
  return items.filter((i) => i.status === "READY" && i.cutoutPublicId === null && i.deletedAt === null);
}

function readDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(BACKFILL_DISMISS_KEY) !== null;
  } catch {
    return false;
  }
}

function writeDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(BACKFILL_DISMISS_KEY, "1");
  } catch {
    /* storage blocked — dismissal just won't persist */
  }
}

export interface BackfillBannerProps {
  items: ClothingItem[];
}

export function BackfillBanner({ items }: BackfillBannerProps) {
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [running, setRunning] = useState(false);
  const [failureToast, setFailureToast] = useState<string | null>(null);
  // ids accepted by a completed reprocess pass — watched for the loop guard.
  const [passIds, setPassIds] = useState<string[] | null>(null);

  const missing = itemsNeedingCutouts(items);

  // Loop guard (derived, no setState-in-effect): a pass completed, everything
  // it touched has settled out of PROCESSING, yet cutouts are still missing —
  // the API flag is likely off, so stop nagging for this session.
  const byId = new Map(items.map((i) => [i.id, i]));
  const guardTripped =
    passIds !== null &&
    passIds.length > 0 &&
    passIds.every((id) => byId.get(id)?.status !== "PROCESSING") &&
    passIds.some((id) => {
      const it = byId.get(id);
      return it !== undefined && it.status === "READY" && it.cutoutPublicId === null;
    });

  useEffect(() => {
    if (guardTripped) writeDismissed();
  }, [guardTripped]);

  async function handleBackfill() {
    setRunning(true);
    const accepted: string[] = [];
    let failures = 0;
    // Sequential on purpose — concurrency 1 is fine at MVP scale (§4.3).
    for (const it of missing) {
      const result = await reprocessItem(it.id);
      if (result.ok) accepted.push(it.id);
      else failures += 1;
    }
    setPassIds(accepted);
    setRunning(false);
    if (failures > 0) {
      setFailureToast(`Couldn't reprocess ${failures} ${failures === 1 ? "item" : "items"}`);
    }
    // Accepted items are PROCESSING now; refresh so polling takes over.
    await queryClient.invalidateQueries({ queryKey: wardrobeKeys.items });
  }

  const visible =
    process.env.NEXT_PUBLIC_CUTOUTS_ENABLED === "true" && !dismissed && !guardTripped && missing.length > 0;

  return (
    <>
      {visible && (
        <div
          role="status"
          className="mb-4 flex items-center gap-3 rounded-md border border-border-hairline bg-surface-elevated px-4 py-2.5"
        >
          <p className="min-w-0 flex-1 truncate text-small text-text-secondary">
            {missing.length === 1
              ? "1 item doesn't have a cutout yet."
              : `${missing.length} items don't have cutouts yet.`}
          </p>
          <button
            type="button"
            onClick={() => void handleBackfill()}
            disabled={running}
            className="rounded-full bg-accent px-4 py-1.5 text-caption font-medium text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {running ? "Adding…" : "Add cutouts"}
          </button>
          <button
            type="button"
            onClick={() => {
              writeDismissed();
              setDismissed(true);
            }}
            className="rounded-full px-3 py-1.5 text-caption text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Not now
          </button>
        </div>
      )}
      {failureToast && <Toast message={failureToast} onDismiss={() => setFailureToast(null)} />}
    </>
  );
}
