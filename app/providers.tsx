"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Single client-boundary that carries the TanStack Query cache for the whole
// app. Created once per browser session via useState so hot navigations don't
// discard the cache. Kept intentionally thin — it wraps `children` (the Server
// Component tree) rather than turning the whole app into a Client Component.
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
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
