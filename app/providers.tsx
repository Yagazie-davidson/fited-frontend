"use client";

import { useState } from "react";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { APP_VERSION } from "@/lib/app-version";
import { createIdbPersister, PERSIST_MAX_AGE_MS } from "@/lib/query-persister";

// Single client-boundary that carries the TanStack Query cache for the whole
// app. Created once per browser session via useState so hot navigations don't
// discard the cache. Kept intentionally thin — it wraps `children` (the Server
// Component tree) rather than turning the whole app into a Client Component.
//
// M6: the cache persists to IndexedDB (lib/query-persister.ts) so wardrobe/
// outfit data survives restarts and renders offline. gcTime must be >= the
// persister's maxAge or the default 5-minute garbage collection would empty
// the cache before it was ever worth restoring. The buster ties persisted
// payloads to the build — deploys invalidate cleanly.
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Wardrobe reads are cheap and freshness matters (a cutout swaps in
            // mid-session), so don't retry storms on error and keep data warm
            // briefly between refocuses.
            staleTime: 10_000,
            retry: 1,
            refetchOnWindowFocus: false,
            gcTime: PERSIST_MAX_AGE_MS,
          },
        },
      }),
  );
  const [persister] = useState(() => createIdbPersister());

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: PERSIST_MAX_AGE_MS, buster: APP_VERSION }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
