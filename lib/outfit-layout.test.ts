import { describe, expect, test } from "vitest";
import { POS_MAX } from "./outfit-geometry";
import type { LayerSlot } from "./wardrobe-types";
import {
  FLAT_LAY_ZONES,
  FLAT_LAY_NUDGE,
  flatLaySlot,
  flatLayPlacement,
  arrangeFlatLay,
  type LayoutPlacement,
} from "./outfit-layout";

function lp(itemId: string, zIndex: number, slotless?: Partial<LayoutPlacement>): LayoutPlacement {
  return { itemId, x: 0.5, y: 0.5, scale: 1, rotation: 0, zIndex, ...slotless };
}

const ALL_SLOTS: LayerSlot[] = [
  "TOP",
  "BOTTOM",
  "FULL_BODY",
  "OUTERWEAR",
  "FOOTWEAR",
  "HEADWEAR",
  "ACCESSORY",
];

describe("flatLaySlot", () => {
  test("passes known slots through and maps missing/unknown to ACCESSORY", () => {
    expect(flatLaySlot("TOP")).toBe("TOP");
    expect(flatLaySlot(undefined)).toBe("ACCESSORY");
    expect(flatLaySlot("MYSTERY" as LayerSlot)).toBe("ACCESSORY");
  });
});

describe("flatLayPlacement", () => {
  test("every slot's first item lands exactly on its template anchor", () => {
    for (const slot of ALL_SLOTS) {
      const zone = FLAT_LAY_ZONES[slot];
      const anchor = zone.anchors[0]!;
      expect(flatLayPlacement(slot, 0)).toEqual({
        x: anchor.x,
        y: anchor.y,
        scale: zone.scale,
        rotation: zone.rotation,
      });
    }
  });

  test("ACCESSORY fills successive column anchors before nudging", () => {
    const zone = FLAT_LAY_ZONES.ACCESSORY;
    zone.anchors.forEach((anchor, i) => {
      expect(flatLayPlacement("ACCESSORY", i)).toMatchObject({ x: anchor.x, y: anchor.y });
    });
  });

  test("ACCESSORY overflow past the column nudges diagonally from the last anchor", () => {
    const zone = FLAT_LAY_ZONES.ACCESSORY;
    const last = zone.anchors[zone.anchors.length - 1]!;
    const n = zone.anchors.length;
    expect(flatLayPlacement("ACCESSORY", n)).toMatchObject({
      x: last.x + FLAT_LAY_NUDGE.x,
      y: last.y + FLAT_LAY_NUDGE.y,
    });
    expect(flatLayPlacement("ACCESSORY", n + 1)).toMatchObject({
      x: last.x + 2 * FLAT_LAY_NUDGE.x,
      y: last.y + 2 * FLAT_LAY_NUDGE.y,
    });
  });

  test("the k-th extra item in a single-anchor slot nudges diagonally by k", () => {
    const anchor = FLAT_LAY_ZONES.TOP.anchors[0]!;
    expect(flatLayPlacement("TOP", 1)).toMatchObject({
      x: anchor.x + FLAT_LAY_NUDGE.x,
      y: anchor.y + FLAT_LAY_NUDGE.y,
    });
    expect(flatLayPlacement("TOP", 2)).toMatchObject({
      x: anchor.x + 2 * FLAT_LAY_NUDGE.x,
      y: anchor.y + 2 * FLAT_LAY_NUDGE.y,
    });
  });

  test("nudged positions clamp to placement bounds", () => {
    const far = flatLayPlacement("FOOTWEAR", 50);
    expect(far.x).toBe(POS_MAX);
    expect(far.y).toBe(POS_MAX);
  });

  test("an unknown slot value falls back to the ACCESSORY zone", () => {
    const zone = FLAT_LAY_ZONES.ACCESSORY;
    expect(flatLayPlacement("MYSTERY" as LayerSlot, 0)).toEqual({
      x: zone.anchors[0]!.x,
      y: zone.anchors[0]!.y,
      scale: zone.scale,
      rotation: zone.rotation,
    });
  });
});

describe("arrangeFlatLay", () => {
  const slots = new Map<string, LayerSlot>([
    ["jeans", "BOTTOM"],
    ["shirt", "TOP"],
    ["cap", "HEADWEAR"],
    ["belt", "ACCESSORY"],
    ["tie", "ACCESSORY"],
  ]);

  test("moves every item to its zone template placement", () => {
    const out = arrangeFlatLay([lp("jeans", 0), lp("shirt", 1)], slots);
    const jeans = out.find((p) => p.itemId === "jeans")!;
    const zone = FLAT_LAY_ZONES.BOTTOM;
    expect(jeans).toMatchObject({
      x: zone.anchors[0]!.x,
      y: zone.anchors[0]!.y,
      scale: zone.scale,
      rotation: zone.rotation,
    });
  });

  test("assigns zIndex 0..n-1 ascending by slot Z rank (garments under accessories)", () => {
    // Deliberately shuffled input z: accessories currently painted first.
    const out = arrangeFlatLay(
      [lp("belt", 0), lp("cap", 1), lp("jeans", 2), lp("shirt", 3)],
      slots,
    );
    const z = Object.fromEntries(out.map((p) => [p.itemId, p.zIndex]));
    expect(new Set(Object.values(z))).toEqual(new Set([0, 1, 2, 3]));
    expect(z.jeans).toBeLessThan(z.shirt!); // BOTTOM rank < TOP rank
    expect(z.shirt).toBeLessThan(z.cap!); // TOP rank < HEADWEAR rank
    expect(z.cap).toBeLessThan(z.belt!); // HEADWEAR rank < ACCESSORY rank
  });

  test("preserves existing relative paint order within a slot", () => {
    const out = arrangeFlatLay([lp("tie", 5), lp("belt", 2)], slots);
    const belt = out.find((p) => p.itemId === "belt")!;
    const tie = out.find((p) => p.itemId === "tie")!;
    expect(belt.zIndex).toBeLessThan(tie.zIndex); // belt painted first, as before
    // Occupancy follows the same order: belt takes the first column anchor.
    expect(belt.y).toBe(FLAT_LAY_ZONES.ACCESSORY.anchors[0]!.y);
    expect(tie.y).toBe(FLAT_LAY_ZONES.ACCESSORY.anchors[1]!.y);
  });

  test("items missing from the slot map are placed as accessories", () => {
    const out = arrangeFlatLay([lp("unknown-thing", 0)], slots);
    const zone = FLAT_LAY_ZONES.ACCESSORY;
    expect(out[0]).toMatchObject({
      itemId: "unknown-thing",
      x: zone.anchors[0]!.x,
      y: zone.anchors[0]!.y,
      scale: zone.scale,
    });
  });

  test("is deterministic and preserves the input array order", () => {
    const input = [lp("belt", 3), lp("jeans", 1), lp("shirt", 0), lp("cap", 2)];
    const a = arrangeFlatLay(input, slots);
    const b = arrangeFlatLay(input, slots);
    expect(a).toEqual(b);
    expect(a.map((p) => p.itemId)).toEqual(["belt", "jeans", "shirt", "cap"]);
  });

  test("does not mutate its input", () => {
    const input = [lp("jeans", 0)];
    const snapshot = structuredClone(input);
    arrangeFlatLay(input, slots);
    expect(input).toEqual(snapshot);
  });
});
