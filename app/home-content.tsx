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
      <div className="dw-fade-in flex max-w-md flex-col items-center gap-6 text-center">
        <div className="flex flex-col items-center gap-4">
          {/* Fited mark: 2x2 colour grid on a navy tile, per Fited Logo.dc.html */}
          <div
            className="grid h-24 w-24 place-content-center rounded-[22%] bg-[#17151F] shadow-[0_10px_20px_rgba(23,21,31,0.18)]"
            style={{ gridTemplateColumns: "32px 32px", gap: 8 }}
          >
            <div className="h-8 w-8 rounded-[28%] bg-[#FF6B5E]" />
            <div className="h-8 w-8 rounded-[28%] bg-[#FFB937]" />
            <div className="h-8 w-8 rounded-[28%] bg-[#3ECF8E]" />
            <div className="h-8 w-8 rounded-[28%] bg-[#4E8DFF]" />
          </div>
          <h1 className="text-h1 font-bold tracking-tight text-text-primary">FITED</h1>
        </div>
        <a
          href="/signin"
          className="dw-focus rounded-sm bg-accent px-6 py-3 text-caption font-medium uppercase tracking-wide text-white"
        >
          Sign in
        </a>
      </div>

      <StatusCard state={state} />
    </main>
  );
}

function StatusCard({ state }: { state: FetchState }) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-md border border-border-hairline bg-surface-elevated p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-caption uppercase text-text-secondary">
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
