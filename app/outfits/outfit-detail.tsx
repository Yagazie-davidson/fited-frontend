"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sheet } from "@/components/ui/sheet";
import { OutfitPreview } from "@/components/ui/outfit-preview";
import type { Outfit } from "@/lib/outfit-types";
import {
  useOutfit,
  useUpdateOutfit,
  useDuplicateOutfit,
  useDeleteOutfit,
  useMarkOutfitWorn,
} from "./queries";

export interface OutfitDetailProps {
  outfitId: string | null;
  onClose: () => void;
}

export function OutfitDetail({ outfitId, onClose }: OutfitDetailProps) {
  const { data: outfit } = useOutfit(outfitId);
  if (!outfitId || !outfit) return null;
  // Keyed by outfit.id so switching to a different outfit remounts the panel,
  // re-initializing local `name` state from fresh data instead of a
  // setState-in-effect sync (mirrors app/wardrobe/item-sheet.tsx).
  return <OutfitDetailPanel key={outfit.id} outfit={outfit} onClose={onClose} />;
}

function OutfitDetailPanel({ outfit, onClose }: { outfit: Outfit; onClose: () => void }) {
  const router = useRouter();
  const update = useUpdateOutfit();
  const duplicate = useDuplicateOutfit();
  const del = useDeleteOutfit();
  const markWorn = useMarkOutfitWorn();

  const [name, setName] = useState(outfit.name ?? "");

  function commitName() {
    const trimmed = name.trim();
    if (trimmed === (outfit.name ?? "")) return;
    void update.mutateAsync({ id: outfit.id, input: { name: trimmed || null } });
  }

  const action =
    "flex items-center justify-center rounded-full border border-border-hairline px-4 py-2.5 text-small font-medium text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

  return (
    <Sheet open onClose={onClose} title={outfit.name ?? "Untitled outfit"}>
      <OutfitPreview items={outfit.items} className="mx-auto max-w-xs" />

      <label className="mt-4 block text-caption text-text-secondary" htmlFor="outfit-name">
        Name
      </label>
      <input
        id="outfit-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commitName}
        placeholder="Untitled outfit"
        className="mt-1 w-full rounded-md border border-border-hairline bg-surface-elevated px-3 py-2 text-body text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      />

      <p className="mt-3 text-caption text-text-secondary">
        Worn {outfit.wearCount} {outfit.wearCount === 1 ? "time" : "times"}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" className={action} onClick={() => markWorn.mutate(outfit.id)}>
          Mark as worn
        </button>
        <button
          type="button"
          className={action}
          onClick={() => router.push(`/outfits/builder?edit=${outfit.id}`)}
        >
          Edit
        </button>
        <button type="button" className={action} onClick={() => duplicate.mutate(outfit.id)}>
          Duplicate
        </button>
        <button
          type="button"
          className={`${action} text-danger`}
          onClick={() => {
            del.mutate(outfit.id);
            onClose();
          }}
        >
          Archive
        </button>
      </div>
    </Sheet>
  );
}
