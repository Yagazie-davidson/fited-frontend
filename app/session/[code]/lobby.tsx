"use client";

import { useState } from "react";
import type { SessionSnapshot } from "@/lib/session-types";
import { startSession, removeParticipant } from "@/lib/sessions-api";

export function Lobby({ snapshot, myUserId }: { snapshot: SessionSnapshot; myUserId: string }) {
  const isHost = snapshot.hostId === myUserId;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/session/${snapshot.code}` : "";

  async function start() {
    setBusy(true);
    setError(null);
    const res = await startSession(snapshot.code);
    setBusy(false);
    if (!res.ok) setError(res.message);
    // On success the SSE `session-started` event drives the view switch.
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: snapshot.title, url: inviteUrl }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
  }

  async function remove(participantId: string) {
    await removeParticipant(snapshot.code, participantId);
  }

  const roster = snapshot.participants.filter((p) => p.status !== "REMOVED");

  return (
    <main className="mx-auto max-w-md p-6">
      <p className="text-xs uppercase tracking-wide text-neutral-500">Style session · lobby</p>
      <h1 className="mt-1 text-2xl">{snapshot.title}</h1>

      <button onClick={share} className="mt-4 w-full border border-black py-2 text-sm">
        Share invite link
      </button>

      <ul className="mt-6 divide-y divide-neutral-200">
        {roster.map((p) => (
          <li key={p.id} className="flex items-center justify-between py-3">
            <span className="text-sm">
              {p.displayName ?? "Guest"} {p.role === "HOST" && <span className="text-neutral-400">· host</span>}
            </span>
            {isHost && p.role !== "HOST" && (
              <button onClick={() => remove(p.id)} className="text-xs text-neutral-500 underline">
                remove
              </button>
            )}
          </li>
        ))}
      </ul>

      {isHost ? (
        <button
          onClick={start}
          disabled={busy || roster.length < 2}
          className="mt-8 w-full border border-black bg-black py-3 text-white disabled:opacity-40"
        >
          {busy ? "Starting…" : "Start session"}
        </button>
      ) : (
        <p className="mt-8 text-center text-sm text-neutral-500">Waiting for the host to start…</p>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </main>
  );
}
