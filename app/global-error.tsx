"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import "./globals.css";

// Replaces the root layout when the layout itself throws, so it must render
// its own <html>/<body> and can't export metadata (see the installed Next
// docs, 01-app/.../file-conventions/error.md — this Next version passes
// `unstable_retry`, not `reset`).
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    reportError(error); // noop until a DSN exists (lib/report-error.ts)
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">500</p>
          <h1 className="text-h1 font-semibold uppercase tracking-tight text-text-primary">
            Something broke
          </h1>
          <button
            type="button"
            onClick={unstable_retry}
            className="dw-focus rounded-sm border border-text-primary px-6 py-3 text-caption font-medium uppercase tracking-wide text-text-primary"
          >
            Retry
          </button>
        </main>
      </body>
    </html>
  );
}
