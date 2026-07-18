"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error); // noop until a DSN exists (lib/report-error.ts)
  }, [error]);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-caption uppercase tracking-wide text-text-secondary">500</p>
      <h1 className="text-h1 font-semibold uppercase tracking-tight text-text-primary">
        Something broke
      </h1>
      <button
        type="button"
        onClick={reset}
        className="dw-focus rounded-sm border border-text-primary px-6 py-3 text-caption font-medium uppercase tracking-wide text-text-primary"
      >
        Retry
      </button>
    </main>
  );
}
