"use client";

import { useOnline } from "@/lib/use-online";

// Slim hairline strip pinned above everything on signed-in surfaces (mounted
// by app/app-chrome.tsx). Read-only offline is the M6 contract: browsing
// works from the persisted caches, mutations fail with an offline message.
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 border-b border-border-hairline bg-surface px-4 py-2 text-center font-mono text-caption uppercase tracking-wide text-text-secondary"
    >
      Offline — showing saved copy
    </div>
  );
}
