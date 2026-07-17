"use client";

import { useState } from "react";
import { Toast } from "@/components/ui/toast";
import { useServiceWorkerUpdate } from "@/lib/use-sw-update";

// "New version available" affordance (M6 spec §3). Long duration — this isn't
// a transient undo toast; it hangs around until acted on or dismissed.
export function SwUpdateToast() {
  const { updateReady, applyUpdate } = useServiceWorkerUpdate();
  const [dismissed, setDismissed] = useState(false);
  if (!updateReady || dismissed) return null;
  return (
    <Toast
      message="New version available"
      actionLabel="Reload"
      onAction={applyUpdate}
      onDismiss={() => setDismissed(true)}
      durationMs={3_600_000}
    />
  );
}
