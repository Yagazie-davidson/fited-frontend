"use client";

import { useEffect, useState } from "react";

// Mirrors fited-api's HealthStatus shape. Duplicated here rather than shared
// across a package boundary — see HANDOFF.md for the two-repo trade-off.
type HealthStatus = {
  status: "ok" | "degraded";
  db: "ok" | "unreachable";
  timestamp: string;
};

type FetchState =
  | { phase: "loading" }
  | { phase: "loaded"; health: HealthStatus }
  | { phase: "error" };

export function HomeContent() {
  const [state, setState] = useState<FetchState>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const res = await fetch("/api/healthz", { cache: "no-store" });
        if (!res.ok && res.status !== 503) throw new Error("unexpected status");
        const health = (await res.json()) as HealthStatus;
        if (!cancelled) setState({ phase: "loaded", health });
      } catch {
        if (!cancelled) setState({ phase: "error" });
      }
    }

    void checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-16 px-6 py-24 md:px-12">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-display font-semibold text-text-primary">
          Digital Wardrobe
        </h1>
        <p className="text-body text-text-secondary">
          Your wardrobe, in your pocket.
        </p>
        <a href="/signin" className="text-small font-medium text-accent">
          Sign in
        </a>
      </div>

      <StatusCard state={state} />
    </main>
  );
}

function StatusCard({ state }: { state: FetchState }) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border-hairline bg-surface-elevated p-6">
      <div className="flex items-center justify-between">
        <span className="text-small font-medium text-text-secondary">
          API status
        </span>
        <StatusPill state={state} />
      </div>
      {state.phase === "loaded" && (
        <dl className="flex flex-col gap-1 text-caption text-text-secondary">
          <div className="flex justify-between">
            <dt>Database</dt>
            <dd>{state.health.db}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Checked</dt>
            <dd>{new Date(state.health.timestamp).toLocaleTimeString()}</dd>
          </div>
        </dl>
      )}
      {state.phase === "error" && (
        <p className="text-caption text-danger">
          Could not reach the API. Is fited-api running?
        </p>
      )}
    </div>
  );
}

function StatusPill({ state }: { state: FetchState }) {
  const label =
    state.phase === "loading"
      ? "Checking…"
      : state.phase === "error"
        ? "Unreachable"
        : state.phase === "loaded" && state.health.status === "ok"
          ? "Online"
          : "Degraded";

  const dotColor =
    state.phase === "loaded" && state.health.status === "ok"
      ? "bg-accent"
      : state.phase === "loading"
        ? "bg-text-secondary"
        : "bg-danger";

  return (
    <span className="flex items-center gap-2 rounded-full border border-border-hairline px-3 py-1 text-caption text-text-primary">
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
      {label}
    </span>
  );
}
