import { beforeEach, describe, expect, test } from "vitest";
import {
  MAX_HISTORY,
  nextZIndex,
  reorderZ,
  pushHistory,
  placementsToInput,
  useBuilderStore,
  type Placement,
} from "./store";

function p(itemId: string, z: number): Placement {
  return { itemId, x: 0.5, y: 0.5, scale: 1, rotation: 0, zIndex: z };
}

describe("nextZIndex", () => {
  test("is 0 for an empty canvas and max+1 otherwise", () => {
    expect(nextZIndex([])).toBe(0);
    expect(nextZIndex([p("a", 0), p("b", 3)])).toBe(4);
  });
});

describe("reorderZ", () => {
  test("bringForward (+1) swaps an item above its upper neighbour", () => {
    const out = reorderZ([p("a", 0), p("b", 1)], "a", 1);
    const byId = Object.fromEntries(out.map((q) => [q.itemId, q.zIndex]));
    expect(byId.a).toBe(1);
    expect(byId.b).toBe(0);
  });
  test("top item cannot go further forward", () => {
    const out = reorderZ([p("a", 0), p("b", 1)], "b", 1);
    expect(out.find((q) => q.itemId === "b")!.zIndex).toBe(1);
  });
});

describe("pushHistory", () => {
  test("caps at MAX_HISTORY, dropping the oldest", () => {
    let past: Placement[][] = [];
    for (let i = 0; i < MAX_HISTORY + 10; i++) past = pushHistory(past, [p(String(i), 0)]);
    expect(past.length).toBe(MAX_HISTORY);
    expect(past[0]![0]!.itemId).toBe("10"); // first 10 dropped
  });
});

describe("placementsToInput", () => {
  test("maps a Placement to the API create/patch item shape", () => {
    expect(placementsToInput([{ itemId: "i", x: 0.4, y: 0.6, scale: 2, rotation: 15, zIndex: 3 }])).toEqual([
      { itemId: "i", x: 0.4, y: 0.6, scale: 2, rotation: 15, zIndex: 3 },
    ]);
  });
});

describe("useBuilderStore", () => {
  beforeEach(() => useBuilderStore.getState().reset());

  test("addItem places at centre by default with an ascending zIndex", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.addItem("b");
    const { placements } = useBuilderStore.getState();
    expect(placements.map((q) => q.itemId)).toEqual(["a", "b"]);
    expect(placements[0]).toMatchObject({ x: 0.5, y: 0.5, zIndex: 0 });
    expect(placements[1]!.zIndex).toBe(1);
  });

  test("moveItem clamps out-of-bounds coordinates", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.moveItem("a", 9, -9);
    const q = useBuilderStore.getState().placements[0]!;
    expect(q.x).toBe(1.5);
    expect(q.y).toBe(-0.5);
  });

  test("transformItem clamps scale and wraps rotation", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.transformItem("a", { scale: 99, rotation: 370 });
    const q = useBuilderStore.getState().placements[0]!;
    expect(q.scale).toBe(5);
    expect(q.rotation).toBe(10);
  });

  test("undo/redo restores prior placement snapshots", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.moveItem("a", 0.2, 0.2);
    useBuilderStore.getState().undo();
    expect(useBuilderStore.getState().placements[0]).toMatchObject({ x: 0.5, y: 0.5 });
    useBuilderStore.getState().redo();
    expect(useBuilderStore.getState().placements[0]).toMatchObject({ x: 0.2, y: 0.2 });
  });

  test("a new mutation clears the redo stack", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.moveItem("a", 0.2, 0.2);
    useBuilderStore.getState().undo();
    useBuilderStore.getState().moveItem("a", 0.7, 0.7);
    expect(useBuilderStore.getState().future).toEqual([]);
    useBuilderStore.getState().redo(); // no-op
    expect(useBuilderStore.getState().placements[0]).toMatchObject({ x: 0.7, y: 0.7 });
  });

  test("removeItem drops the placement and deselects it", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.select("a");
    s.removeItem("a");
    expect(useBuilderStore.getState().placements).toEqual([]);
    expect(useBuilderStore.getState().selectedItemId).toBeNull();
  });

  test("loadOutfit hydrates id/name/placements and clears history", () => {
    const s = useBuilderStore.getState();
    s.addItem("a");
    s.loadOutfit({
      id: "o1",
      userId: "u",
      name: "Friday",
      isFavorite: false,
      wearCount: 0,
      lastWornAt: null,
      deletedAt: null,
      createdAt: "",
      updatedAt: "",
      items: [
        {
          id: "oi1",
          outfitId: "o1",
          itemId: "x",
          x: 0.3,
          y: 0.3,
          scale: 1,
          rotation: 0,
          zIndex: 0,
          createdAt: "",
          item: { id: "x", name: null, categoryId: "c", cutoutPublicId: null, dominantHex: null, status: "READY", deletedAt: null },
        },
      ],
    });
    const st = useBuilderStore.getState();
    expect(st.outfitId).toBe("o1");
    expect(st.name).toBe("Friday");
    expect(st.placements.map((q) => q.itemId)).toEqual(["x"]);
    expect(st.past).toEqual([]);
    expect(st.future).toEqual([]);
  });
});
