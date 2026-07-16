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
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <p
          className="dw-fade-in font-mono text-caption uppercase tracking-[0.2em] text-text-secondary"
          style={{ animationDelay: "0ms" }}
        >
          Your closet, digitized
        </p>
        <h1
          className="dw-fade-in font-display text-[clamp(2.5rem,8vw,3.5rem)] italic leading-[1.05] text-text-primary"
          style={{ animationDelay: "100ms" }}
        >
          Digital Wardrobe
        </h1>
        <p className="dw-fade-in text-body text-text-secondary" style={{ animationDelay: "200ms" }}>
          Every piece you own. Every fit you love.
        </p>
        <a
          href="/signin"
          className="dw-sticker dw-focus dw-fade-in rounded-full px-6 py-3 font-mono text-small font-bold uppercase tracking-wider text-text-primary"
          style={{ animationDelay: "300ms" }}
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
        <span className="font-mono text-caption uppercase tracking-wider text-text-secondary">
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
