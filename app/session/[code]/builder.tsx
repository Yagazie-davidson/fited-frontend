"use client";

import { useState } from "react";
import type { SessionSnapshot } from "@/lib/session-types";
import { contribute, skipTurn } from "@/lib/sessions-api";
import { selectIsMyTurn, selectActiveParticipant } from "./store";
import { SessionCanvas } from "./session-canvas";

export function Builder({ snapshot, myUserId }: { snapshot: SessionSnapshot; myUserId: string }) {
  const state = { snapshot };
  const myTurn = selectIsMyTurn(state, myUserId);
  const active = selectActiveParticipant(state);
  const isHost = snapshot.hostId === myUserId;

  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const available = snapshot.pool.filter((p) => !p.used);
  // Default placement: center; a future iteration adds drag/scale/rotate.
  const placement = { x: 0.5, y: 0.5 };

  async function submit() {
    if (!picked) return;
    setBusy(true);
    setError(null);
    const res = await contribute(snapshot.code, {
      itemId: picked,
      expectedCursor: snapshot.turnCursor,
      x: placement.x,
      y: placement.y,
      zIndex: snapshot.contributions.length,
    });
    setBusy(false);
    if (res.ok) setPicked(null);
    else setError(res.message);
  }

  return (
    <main className="mx-auto max-w-md p-4">
      <p className="text-center text-sm">
        {myTurn ? (
          <span className="font-medium">Your turn</span>
        ) : (
          <span className="text-neutral-500">Waiting for {active?.displayName ?? "…"}…</span>
        )}
      </p>

      <div className="mt-3">
        <SessionCanvas snapshot={snapshot} preview={myTurn && picked ? { itemId: picked, ...placement } : null} />
      </div>

      {myTurn ? (
        <>
          <p className="mt-4 text-xs uppercase tracking-wide text-neutral-500">Pick one item</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {available.map((it) => (
              <li key={it.itemId}>
                <button
                  onClick={() => setPicked(it.itemId)}
                  aria-pressed={picked === it.itemId}
                  className={`w-full border p-2 text-left text-sm ${picked === it.itemId ? "border-black bg-black text-white" : "border-neutral-300"}`}
                >
                  {it.name ?? "Untitled"}
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={submit}
            disabled={busy || !picked}
            className="mt-6 w-full border border-black bg-black py-3 text-white disabled:opacity-40"
          >
            {busy ? "Submitting…" : "Submit"}
          </button>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </>
      ) : (
        isHost && (
          <button onClick={() => skipTurn(snapshot.code)} className="mt-6 w-full border border-neutral-300 py-2 text-xs text-neutral-500">
            Skip this turn
          </button>
        )
      )}
    </main>
  );
}
