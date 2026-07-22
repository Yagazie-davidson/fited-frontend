"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSession } from "@/lib/sessions-api";

export interface SelectableItem {
  id: string;
  name: string | null;
  cutoutPublicId: string | null;
  originalPublicId: string;
  dominantHex: string | null;
  categoryId: string;
}

export function CreateForm({ items }: { items: SelectableItem[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    if (selected.size === 0 || title.trim() === "") return;
    setBusy(true);
    setError(null);
    const res = await createSession({ title: title.trim(), itemIds: [...selected] });
    setBusy(false);
    if (res.ok) router.push(`/session/${res.data.code}`);
    else setError(res.message);
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl">New style session</h1>

      <label htmlFor="title" className="mt-6 block text-xs uppercase tracking-wide text-neutral-500">
        Session title
      </label>
      <input
        id="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mt-1 w-full border border-black px-3 py-2"
        placeholder="Friday fit"
      />

      <p className="mt-6 text-xs uppercase tracking-wide text-neutral-500">
        Items in play ({selected.size})
      </p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {items.map((it) => {
          const isSel = selected.has(it.id);
          return (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => toggle(it.id)}
                aria-pressed={isSel}
                className={`w-full border p-2 text-left text-sm ${isSel ? "border-black bg-black text-white" : "border-neutral-300"}`}
              >
                {it.name ?? "Untitled"}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        onClick={submit}
        disabled={busy || selected.size === 0 || title.trim() === ""}
        className="mt-8 w-full border border-black bg-black py-3 text-white disabled:opacity-40"
      >
        {busy ? "Creating…" : "Create session"}
      </button>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </main>
  );
}
