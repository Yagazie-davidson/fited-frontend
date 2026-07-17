import { create } from "zustand";
import type { Outfit, OutfitPlacementInput } from "@/lib/outfit-types";
import type { LayerSlot } from "@/lib/wardrobe-types";
import { clampPos, clampScale, normalizeRotation } from "@/lib/outfit-geometry";
import { arrangeFlatLay } from "@/lib/outfit-layout";
import { OUTFIT_DRAFT_KEY } from "@/lib/storage-keys";

// Transient builder state. Only `placements` is history-tracked (undo/redo is
// for layout edits); selection and name are not. The whole draft (outfitId +
// name + placements) autosaves to localStorage so a refresh mid-build survives.

export interface Placement {
  itemId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface BuilderDraft {
  outfitId: string | null;
  name: string;
  placements: Placement[];
}

export const MAX_HISTORY = 50;
export const DRAFT_KEY = OUTFIT_DRAFT_KEY;

/** Lowest free zIndex (max existing + 1, or 0 on an empty canvas). */
export function nextZIndex(placements: Placement[]): number {
  return placements.length === 0 ? 0 : Math.max(...placements.map((p) => p.zIndex)) + 1;
}

/**
 * Move one item one step forward (dir=+1) or back (dir=-1) in paint order by
 * swapping zIndex with its adjacent neighbour. No-op at the ends.
 */
export function reorderZ(placements: Placement[], itemId: string, dir: 1 | -1): Placement[] {
  const ordered = [...placements].sort((a, b) => a.zIndex - b.zIndex);
  const idx = ordered.findIndex((p) => p.itemId === itemId);
  const swapIdx = idx + dir;
  if (idx === -1 || swapIdx < 0 || swapIdx >= ordered.length) return placements;
  const a = ordered[idx]!;
  const b = ordered[swapIdx]!;
  const az = a.zIndex;
  return placements.map((p) => {
    if (p.itemId === a.itemId) return { ...p, zIndex: b.zIndex };
    if (p.itemId === b.itemId) return { ...p, zIndex: az };
    return p;
  });
}

/** Append the current placements to history, capping length at MAX_HISTORY. */
export function pushHistory(past: Placement[][], present: Placement[]): Placement[][] {
  const next = [...past, present];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

export function outfitToPlacements(outfit: Outfit): Placement[] {
  return outfit.items.map((i) => ({
    itemId: i.itemId,
    x: i.x,
    y: i.y,
    scale: i.scale,
    rotation: i.rotation,
    zIndex: i.zIndex,
  }));
}

export function placementsToInput(placements: Placement[]): OutfitPlacementInput[] {
  return placements.map((p) => ({
    itemId: p.itemId,
    x: p.x,
    y: p.y,
    scale: p.scale,
    rotation: p.rotation,
    zIndex: p.zIndex,
  }));
}

// --- localStorage draft persistence (guarded for SSR / disabled storage) ---
export function readDraft(): BuilderDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as BuilderDraft) : null;
  } catch {
    return null;
  }
}
export function writeDraft(draft: BuilderDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage full or blocked — autosave is best-effort */
  }
}
export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

interface BuilderState extends BuilderDraft {
  selectedItemId: string | null;
  past: Placement[][];
  future: Placement[][];
  addItem: (itemId: string, x?: number, y?: number, opts?: { scale?: number; rotation?: number }) => void;
  arrange: (slots: ReadonlyMap<string, LayerSlot>) => void;
  removeItem: (itemId: string) => void;
  moveItem: (itemId: string, x: number, y: number) => void;
  transformItem: (itemId: string, patch: { scale?: number; rotation?: number }) => void;
  bringForward: (itemId: string) => void;
  sendBackward: (itemId: string) => void;
  select: (itemId: string | null) => void;
  setName: (name: string) => void;
  undo: () => void;
  redo: () => void;
  loadOutfit: (outfit: Outfit) => void;
  loadDraft: (draft: BuilderDraft) => void;
  reset: () => void;
}

const EMPTY = { outfitId: null, name: "", placements: [] as Placement[] };

export const useBuilderStore = create<BuilderState>((set, get) => {
  /** Apply a placements transform, recording history + clearing redo. */
  const commit = (fn: (prev: Placement[]) => Placement[]) => {
    const { placements, past } = get();
    const next = fn(placements);
    if (next === placements) return; // no-op guard (e.g. reorder at an end)
    set({ placements: next, past: pushHistory(past, placements), future: [] });
  };

  return {
    ...EMPTY,
    selectedItemId: null,
    past: [],
    future: [],

    addItem: (itemId, x = 0.5, y = 0.5, opts = {}) =>
      commit((prev) =>
        prev.some((p) => p.itemId === itemId)
          ? prev
          : [
              ...prev,
              {
                itemId,
                x: clampPos(x),
                y: clampPos(y),
                scale: clampScale(opts.scale ?? 1),
                rotation: normalizeRotation(opts.rotation ?? 0),
                zIndex: nextZIndex(prev),
              },
            ],
      ),

    // One history entry for the whole recomposition, so a single Undo restores
    // the prior layout. Returning `prev` when nothing changed keeps commit's
    // reference-equality no-op guard working.
    arrange: (slots) =>
      commit((prev) => {
        const next = arrangeFlatLay(prev, slots);
        const unchanged = next.every((p, i) => {
          const q = prev[i]!;
          return (
            p.x === q.x && p.y === q.y && p.scale === q.scale && p.rotation === q.rotation && p.zIndex === q.zIndex
          );
        });
        return unchanged ? prev : next;
      }),

    removeItem: (itemId) => {
      commit((prev) => prev.filter((p) => p.itemId !== itemId));
      if (get().selectedItemId === itemId) set({ selectedItemId: null });
    },

    moveItem: (itemId, x, y) =>
      commit((prev) =>
        prev.map((p) => (p.itemId === itemId ? { ...p, x: clampPos(x), y: clampPos(y) } : p)),
      ),

    transformItem: (itemId, patch) =>
      commit((prev) =>
        prev.map((p) =>
          p.itemId === itemId
            ? {
                ...p,
                ...(patch.scale !== undefined ? { scale: clampScale(patch.scale) } : {}),
                ...(patch.rotation !== undefined ? { rotation: normalizeRotation(patch.rotation) } : {}),
              }
            : p,
        ),
      ),

    bringForward: (itemId) => commit((prev) => reorderZ(prev, itemId, 1)),
    sendBackward: (itemId) => commit((prev) => reorderZ(prev, itemId, -1)),

    select: (itemId) => set({ selectedItemId: itemId }),
    setName: (name) => set({ name }),

    undo: () => {
      const { past, future, placements } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1]!;
      set({ placements: previous, past: past.slice(0, -1), future: [placements, ...future] });
    },
    redo: () => {
      const { past, future, placements } = get();
      if (future.length === 0) return;
      const next = future[0]!;
      set({ placements: next, past: [...past, placements], future: future.slice(1) });
    },

    loadOutfit: (outfit) =>
      set({
        outfitId: outfit.id,
        name: outfit.name ?? "",
        placements: outfitToPlacements(outfit),
        selectedItemId: null,
        past: [],
        future: [],
      }),
    loadDraft: (draft) =>
      set({ ...draft, selectedItemId: null, past: [], future: [] }),
    reset: () => set({ ...EMPTY, selectedItemId: null, past: [], future: [] }),
  };
});
