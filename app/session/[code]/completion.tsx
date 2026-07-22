"use client";

import Link from "next/link";
import { useState } from "react";
import type { SessionSnapshot } from "@/lib/session-types";
import { saveSession } from "@/lib/sessions-api";
import { SessionCanvas } from "./session-canvas";

export function Completion({ snapshot, myUserId }: { snapshot: SessionSnapshot; myUserId: string }) {
  const isHost = snapshot.hostId === myUserId;
  const [name, setName] = useState(snapshot.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOutfitId, setSavedOutfitId] = useState<string | null>(snapshot.outfitId);

  async function save() {
    setBusy(true);
    setError(null);
    const res = await saveSession(snapshot.code, name.trim() || snapshot.title);
    setBusy(false);
    if (res.ok) setSavedOutfitId(res.data.outfitId);
    else setError(res.message);
  }

  return (
    <main className="mx-auto max-w-md p-4">
      <p className="text-center text-xs uppercase tracking-wide text-neutral-500">Complete</p>
      <div className="mt-3">
        <SessionCanvas snapshot={snapshot} />
      </div>

      {savedOutfitId ? (
        <div className="mt-6 text-center">
          <p className="text-sm text-neutral-500">Saved to your outfits.</p>
          <Link href={`/outfits/${savedOutfitId}`} className="mt-2 inline-block border border-black px-4 py-2 text-sm">
            View outfit
          </Link>
        </div>
      ) : isHost ? (
        <div className="mt-6">
          <label htmlFor="outfit-name" className="block text-xs uppercase tracking-wide text-neutral-500">
            Outfit name
          </label>
          <input
            id="outfit-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full border border-black px-3 py-2"
          />
          <button
            onClick={save}
            disabled={busy}
            className="mt-4 w-full border border-black bg-black py-3 text-white disabled:opacity-40"
          >
            {busy ? "Saving…" : "Save to my outfits"}
          </button>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      ) : (
        <p className="mt-6 text-center text-sm text-neutral-500">Waiting for the host to save this outfit…</p>
      )}
    </main>
  );
}
