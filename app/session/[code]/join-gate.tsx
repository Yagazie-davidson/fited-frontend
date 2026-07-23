"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { JoinableView } from "@/lib/session-types";
import { joinSession } from "@/lib/sessions-api";

export function JoinGate({ view }: { view: JoinableView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setBusy(true);
    setError(null);
    const res = await joinSession(view.code);
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.message);
  }

  return (
    <main className="mx-auto max-w-md p-8">
      <p className="text-xs uppercase tracking-wide text-neutral-500">Style session</p>
      <h1 className="mt-1 text-2xl">{view.title}</h1>
      <p className="mt-2 text-sm text-neutral-500">
        {view.hostDisplayName ?? "Someone"} invited you · {view.participantCount} in
      </p>
      <button
        onClick={join}
        disabled={busy || view.status !== "LOBBY"}
        className="mt-6 w-full border border-black bg-black py-3 text-white disabled:opacity-40"
      >
        {view.status === "LOBBY" ? (busy ? "Joining…" : "Join session") : "This session has started"}
      </button>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </main>
  );
}
