"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useItems, flattenItems } from "@/app/wardrobe/queries";
import { uuidv7 } from "@/lib/uuidv7";
import { clampPos, pixelToCenter } from "@/lib/outfit-geometry";
import { Toast } from "@/components/ui/toast";
import type { OutfitItemFacts } from "@/lib/outfit-types";
import { useCreateOutfit, useUpdateOutfit, useOutfit } from "../queries";
import {
  useBuilderStore,
  readDraft,
  writeDraft,
  clearDraft,
  placementsToInput,
} from "./store";
import { Canvas } from "./canvas";
import { Tray } from "./tray";

export interface BuilderViewProps {
  editId: string | null;
}

export function BuilderView({ editId }: BuilderViewProps) {
  const router = useRouter();
  const { data: itemsData } = useItems({});
  const wardrobe = flattenItems(itemsData);

  const createOutfit = useCreateOutfit();
  const updateOutfit = useUpdateOutfit();
  const { data: editing } = useOutfit(editId);

  const outfitId = useBuilderStore((s) => s.outfitId);
  const name = useBuilderStore((s) => s.name);
  const placements = useBuilderStore((s) => s.placements);
  const past = useBuilderStore((s) => s.past);
  const future = useBuilderStore((s) => s.future);
  const setName = useBuilderStore((s) => s.setName);
  const addItem = useBuilderStore((s) => s.addItem);
  const undo = useBuilderStore((s) => s.undo);
  const redo = useBuilderStore((s) => s.redo);
  const loadOutfit = useBuilderStore((s) => s.loadOutfit);
  const loadDraft = useBuilderStore((s) => s.loadDraft);
  const reset = useBuilderStore((s) => s.reset);

  const [error, setError] = useState<string | null>(null);

  // Facts map (itemId → member facts) for the canvas, from the loaded wardrobe.
  const facts = useMemo(() => {
    const map = new Map<string, OutfitItemFacts>();
    for (const i of wardrobe) {
      map.set(i.id, {
        id: i.id,
        name: i.name,
        categoryId: i.categoryId,
        cutoutPublicId: i.cutoutPublicId,
        dominantHex: i.dominantHex,
        status: i.status,
        deletedAt: i.deletedAt,
      });
    }
    return map;
  }, [wardrobe]);

  // Hydrate: editing an existing outfit loads it; otherwise restore a draft once.
  useEffect(() => {
    if (editId) {
      if (editing) loadOutfit(editing);
      return;
    }
    const draft = readDraft();
    if (draft) loadDraft(draft);
    else reset();
    // Only run on mount / when the edit target resolves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, editing]);

  // Autosave the draft after every change (skip while editing a saved outfit —
  // those persist via Save, not the local draft slot).
  useEffect(() => {
    if (editId) return;
    writeDraft({ outfitId, name, placements });
  }, [editId, outfitId, name, placements]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // Drop from tray → canvas: map the dragged element's landed centre to
  // normalized canvas coordinates and add the item there.
  function handleDragEnd(event: DragEndEvent) {
    const itemId = event.active.data.current?.itemId as string | undefined;
    if (!itemId || event.over?.id !== "canvas") return;
    const canvasEl = document.querySelector("[data-canvas-box]") as HTMLElement | null;
    const dragged = event.active.rect.current.translated;
    if (!canvasEl || !dragged) {
      addItem(itemId); // fall back to centre if geometry is unavailable
      return;
    }
    const rect = canvasEl.getBoundingClientRect();
    const centerX = dragged.left + dragged.width / 2 - rect.left;
    const centerY = dragged.top + dragged.height / 2 - rect.top;
    const norm = pixelToCenter({ x: centerX, y: centerY }, { width: rect.width, height: rect.height });
    addItem(itemId, clampPos(norm.x), clampPos(norm.y));
  }

  async function handleSave() {
    setError(null);
    const items = placementsToInput(placements);
    try {
      if (editId && outfitId) {
        await updateOutfit.mutateAsync({ id: outfitId, input: { name: name || null, items } });
      } else {
        await createOutfit.mutateAsync({ id: uuidv7(), items, ...(name ? { name } : {}) });
      }
      clearDraft();
      reset();
      router.push("/outfits");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save this outfit.");
    }
  }

  const saving = createOutfit.isPending || updateOutfit.isPending;

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-6 md:px-8">
        <div className="mb-4 flex items-center gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Untitled outfit"
            aria-label="Outfit name"
            className="flex-1 rounded-md border border-border-hairline bg-surface-elevated px-3 py-2 text-body text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="rounded-full border border-border-hairline px-3 py-2 text-small text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="rounded-full border border-border-hairline px-3 py-2 text-small text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Redo
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={placements.length === 0 || saving}
            className="rounded-full bg-accent px-5 py-2 text-small font-medium text-white disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>

        <Canvas facts={facts} />

        <div className="mt-6 border-t border-border-hairline">
          <Tray items={wardrobe} />
        </div>
      </main>

      {error && <Toast message={error} onDismiss={() => setError(null)} />}
    </DndContext>
  );
}
