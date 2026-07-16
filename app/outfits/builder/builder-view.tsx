"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useItems, useCategories, flattenItems } from "@/app/wardrobe/queries";
import { uuidv7 } from "@/lib/uuidv7";
import { clampPos, pixelToCenter } from "@/lib/outfit-geometry";
import { flatLaySlot, flatLayPlacement } from "@/lib/outfit-layout";
import { Toast } from "@/components/ui/toast";
import type { OutfitItemFacts } from "@/lib/outfit-types";
import type { Category, ClothingItem, LayerSlot } from "@/lib/wardrobe-types";
import { useCreateOutfit, useUpdateOutfit, useOutfit } from "../queries";
import {
  useBuilderStore,
  readDraft,
  writeDraft,
  clearDraft,
  placementsToInput,
} from "./store";
import { Canvas } from "./canvas";
import { Tray, TrayThumbImage } from "./tray";

export interface BuilderViewProps {
  editId: string | null;
}

/** itemId → layerSlot from the loaded wardrobe + categories; items whose
 * category is unknown are simply absent (the layout engine treats missing as
 * ACCESSORY). Pure so it's unit-testable. */
export function buildSlotMap(items: ClothingItem[], categories: Category[] | undefined): Map<string, LayerSlot> {
  const byCategory = new Map((categories ?? []).map((c) => [c.id, c.layerSlot]));
  const map = new Map<string, LayerSlot>();
  for (const item of items) {
    const slot = byCategory.get(item.categoryId);
    if (slot !== undefined) map.set(item.id, slot);
  }
  return map;
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Placement for a tray→canvas drop: the drop point is respected exactly
 * (clamped to bounds) and the item arrives at its slot's template scale —
 * rotation stays 0, the user placed it deliberately (spec §5.3). Without
 * geometry there's no x/y (centre-add fallback), but the scale still applies.
 */
export function trayDropPlacement(
  slot: LayerSlot | undefined,
  draggedRect: Rect | null,
  canvasRect: Rect | null,
): { x?: number; y?: number; scale: number } {
  const scale = flatLayPlacement(flatLaySlot(slot), 0).scale;
  if (!draggedRect || !canvasRect) return { scale };
  const centerX = draggedRect.left + draggedRect.width / 2 - canvasRect.left;
  const centerY = draggedRect.top + draggedRect.height / 2 - canvasRect.top;
  const norm = pixelToCenter({ x: centerX, y: centerY }, { width: canvasRect.width, height: canvasRect.height });
  return { x: clampPos(norm.x), y: clampPos(norm.y), scale };
}

export function BuilderView({ editId }: BuilderViewProps) {
  const router = useRouter();
  const { data: itemsData } = useItems({});
  const wardrobe = flattenItems(itemsData);
  const { data: categories } = useCategories();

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
  const arrange = useBuilderStore((s) => s.arrange);
  const undo = useBuilderStore((s) => s.undo);
  const redo = useBuilderStore((s) => s.redo);
  const loadOutfit = useBuilderStore((s) => s.loadOutfit);
  const loadDraft = useBuilderStore((s) => s.loadDraft);
  const reset = useBuilderStore((s) => s.reset);

  const [error, setError] = useState<string | null>(null);
  // The wardrobe item currently being dragged from the tray, shown in a
  // portaled DragOverlay: the tray thumb itself sits inside an overflow-
  // scrolling strip and would be clipped (and z-stacked under canvas items)
  // if it moved in place.
  const [activeDrag, setActiveDrag] = useState<ClothingItem | null>(null);

  // Facts map (itemId → member facts) for the canvas, from the loaded wardrobe.
  const facts = useMemo(() => {
    const map = new Map<string, OutfitItemFacts>();
    for (const i of wardrobe) {
      map.set(i.id, {
        id: i.id,
        name: i.name,
        categoryId: i.categoryId,
        originalPublicId: i.originalPublicId,
        cutoutPublicId: i.cutoutPublicId,
        dominantHex: i.dominantHex,
        status: i.status,
        deletedAt: i.deletedAt,
      });
    }
    return map;
  }, [wardrobe]);

  // itemId → layerSlot, driving tap-to-add zones, drop scale, and Arrange.
  const slots = useMemo(() => buildSlotMap(wardrobe, categories), [wardrobe, categories]);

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

  function handleDragStart(event: DragStartEvent) {
    const itemId = event.active.data.current?.itemId as string | undefined;
    setActiveDrag(wardrobe.find((i) => i.id === itemId) ?? null);
  }

  // Drop from tray → canvas: the drop point is respected exactly, but the
  // item arrives at its slot's template scale (§5.3).
  function handleDragEnd(event: DragEndEvent) {
    setActiveDrag(null);
    const itemId = event.active.data.current?.itemId as string | undefined;
    if (!itemId || event.over?.id !== "canvas") return;
    const canvasEl = document.querySelector("[data-canvas-box]") as HTMLElement | null;
    const spot = trayDropPlacement(
      slots.get(itemId),
      event.active.rect.current.translated,
      canvasEl ? canvasEl.getBoundingClientRect() : null,
    );
    addItem(itemId, spot.x, spot.y, { scale: spot.scale });
  }

  // Tap on an unplaced tray thumb: smart drop into the item's body-order zone —
  // position, scale, and rotation all from the flat-lay template.
  function handleTrayAdd(itemId: string) {
    const slot = flatLaySlot(slots.get(itemId));
    const prior = placements.filter((p) => flatLaySlot(slots.get(p.itemId)) === slot).length;
    const spot = flatLayPlacement(slot, prior);
    addItem(itemId, spot.x, spot.y, { scale: spot.scale, rotation: spot.rotation });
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
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDrag(null)}
    >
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
            onClick={() => arrange(slots)}
            disabled={placements.length === 0}
            aria-label="Arrange"
            className="rounded-full border border-border-hairline px-3 py-2 text-small text-text-primary disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Arrange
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
          <Tray items={wardrobe} onAdd={handleTrayAdd} />
        </div>
      </main>

      {error && <Toast message={error} onDismiss={() => setError(null)} />}

      {/* Portaled to <body> so no ancestor overflow/stacking context can
          clip the drag preview; dropAnimation off — on drop the real canvas
          item appears where the preview was, a fly-back would read as a
          failed drop. */}
      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay dropAnimation={null}>
            {activeDrag && (
              <div
                data-drag-overlay
                className="relative h-20 w-20 overflow-hidden rounded-md border border-border-hairline bg-surface-elevated shadow-lg"
              >
                <TrayThumbImage item={activeDrag} />
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}
