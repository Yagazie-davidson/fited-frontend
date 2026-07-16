// Pure flat-lay layout engine for the outfit canvas. No React, no DOM —
// deterministic transforms only, same discipline as outfit-geometry.ts.
// Composes the reference-pin arrangement: garments in body order down the
// left, accessories stacked in a right-hand column, shoes angled at the
// bottom, accessories painted last so a tie can drape over the jeans.

import { clampPos } from "./outfit-geometry";
import type { LayerSlot } from "./wardrobe-types";

// Structurally identical to the builder store's Placement — hand-mirrored per
// D1 (this module must not depend on the store; the store depends on it).
export interface LayoutPlacement {
  itemId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface FlatLayZone {
  /** Anchor centres (normalized 0..1) filled in order; extras nudge past the last. */
  anchors: readonly { x: number; y: number }[];
  scale: number;
  rotation: number;
  /** Paint-order rank across slots: lower ranks are painted underneath. */
  zRank: number;
}

/**
 * Zone template on the 3:4 canvas (center-anchored). Starting values from the
 * design spec §5.1, tunable in the visual pass — tests assert against these
 * exported constants, not re-stated literals.
 */
export const FLAT_LAY_ZONES: Record<LayerSlot, FlatLayZone> = {
  FULL_BODY: { anchors: [{ x: 0.35, y: 0.42 }], scale: 1.6, rotation: 0, zRank: 0 },
  BOTTOM: { anchors: [{ x: 0.38, y: 0.55 }], scale: 1.4, rotation: 0, zRank: 1 },
  TOP: { anchors: [{ x: 0.32, y: 0.22 }], scale: 1.15, rotation: 0, zRank: 2 },
  OUTERWEAR: { anchors: [{ x: 0.3, y: 0.21 }], scale: 1.2, rotation: 0, zRank: 3 },
  FOOTWEAR: { anchors: [{ x: 0.42, y: 0.88 }], scale: 0.95, rotation: -6, zRank: 4 },
  HEADWEAR: { anchors: [{ x: 0.78, y: 0.58 }], scale: 0.6, rotation: 0, zRank: 5 },
  ACCESSORY: {
    anchors: [
      { x: 0.78, y: 0.1 },
      { x: 0.78, y: 0.28 },
      { x: 0.78, y: 0.42 },
      { x: 0.78, y: 0.74 },
    ],
    scale: 0.55,
    rotation: 0,
    zRank: 6,
  },
};

/** Diagonal offset applied per overflow item once a zone's anchors run out. */
export const FLAT_LAY_NUDGE = { x: 0.08, y: 0.06 } as const;

/** ACCESSORY is the safest zone for anything unrecognized (spec §5.1). */
export function flatLaySlot(slot: LayerSlot | undefined): LayerSlot {
  return slot !== undefined && slot in FLAT_LAY_ZONES ? slot : "ACCESSORY";
}

function zoneFor(slot: LayerSlot | undefined): FlatLayZone {
  return FLAT_LAY_ZONES[flatLaySlot(slot)];
}

/**
 * Template placement for the (priorSameSlotCount+1)-th item of a slot: fills
 * the zone's anchors in order, then nudges diagonally by FLAT_LAY_NUDGE per
 * extra item, clamped to placement bounds. Deterministic.
 */
export function flatLayPlacement(
  slot: LayerSlot,
  priorSameSlotCount: number,
): { x: number; y: number; scale: number; rotation: number } {
  const zone = zoneFor(slot);
  const anchorIdx = Math.min(priorSameSlotCount, zone.anchors.length - 1);
  const overflow = priorSameSlotCount - anchorIdx;
  const anchor = zone.anchors[anchorIdx]!;
  return {
    x: clampPos(anchor.x + FLAT_LAY_NUDGE.x * overflow),
    y: clampPos(anchor.y + FLAT_LAY_NUDGE.y * overflow),
    scale: zone.scale,
    rotation: zone.rotation,
  };
}

/**
 * Recompose every placement into the flat-lay template. Items keep their
 * identity and input array order; x/y/scale/rotation come from the template,
 * and zIndex is reassigned 0..n-1 ascending by slot Z rank (garments
 * underneath, accessories painted last), preserving each slot's existing
 * relative paint order (by current zIndex) — which also decides anchor
 * occupancy within the slot.
 */
export function arrangeFlatLay(
  placements: LayoutPlacement[],
  slots: ReadonlyMap<string, LayerSlot>,
): LayoutPlacement[] {
  // Paint order across the whole canvas: slot rank first, then the items'
  // existing relative order within the slot.
  const painted = [...placements].sort((a, b) => {
    const rankDiff = zoneFor(slots.get(a.itemId)).zRank - zoneFor(slots.get(b.itemId)).zRank;
    return rankDiff !== 0 ? rankDiff : a.zIndex - b.zIndex;
  });

  const next = new Map<string, LayoutPlacement>();
  const seenPerRank = new Map<number, number>();
  painted.forEach((p, paintIndex) => {
    const slot = slots.get(p.itemId) ?? "ACCESSORY";
    const rank = zoneFor(slot).zRank;
    const prior = seenPerRank.get(rank) ?? 0;
    seenPerRank.set(rank, prior + 1);
    next.set(p.itemId, { ...p, ...flatLayPlacement(slot, prior), zIndex: paintIndex });
  });

  return placements.map((p) => next.get(p.itemId)!);
}
