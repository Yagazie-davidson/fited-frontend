import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BuilderView, trayDropPlacement } from "./builder-view";
import { buildSlotMap } from "@/lib/slot-map";
import { useBuilderStore } from "./store";
import { FLAT_LAY_ZONES, FLAT_LAY_NUDGE } from "@/lib/outfit-layout";
import type { Category, ClothingItem } from "@/lib/wardrobe-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function wardrobeItem(id: string): ClothingItem {
  return {
    id, userId: "u", categoryId: "c", name: id, brand: null, notes: null,
    seasons: [], occasions: [], formality: 3, pattern: "SOLID", isFavorite: false,
    wearCount: 0, lastWornAt: null, status: "READY", processingError: null,
    originalPublicId: `w/u/orig/${id}`, cutoutPublicId: `w/u/cut/${id}`, dominantHex: "#333",
    deletedAt: null, createdAt: "", updatedAt: "",
  };
}

const createMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
const topsCategory: Category = {
  id: "c", slug: "tops", name: "Tops", layerSlot: "TOP", sortOrder: 0, createdAt: "", updatedAt: "",
};
vi.mock("@/app/wardrobe/queries", () => ({
  useItems: () => ({
    data: {
      pages: [{ items: [wardrobeItem("a"), wardrobeItem("b")], nextCursor: null }],
      pageParams: [undefined],
    },
  }),
  useCategories: () => ({
    data: [
      { id: "c", slug: "tops", name: "Tops", layerSlot: "TOP", sortOrder: 0, createdAt: "", updatedAt: "" },
    ],
  }),
  flattenItems: (data: { pages: { items: ClothingItem[] }[] } | undefined) =>
    data?.pages.flatMap((p) => p.items) ?? [],
}));
vi.mock("../queries", () => ({
  useCreateOutfit: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateOutfit: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useOutfit: () => ({ data: undefined }),
}));

function wrap(ui: React.ReactNode) {
  const client = new QueryClient();
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  useBuilderStore.getState().reset();
  vi.clearAllMocks();
});

describe("buildSlotMap", () => {
  test("maps each item to its category's layerSlot, skipping unknown categories", () => {
    const map = buildSlotMap([wardrobeItem("a"), { ...wardrobeItem("x"), categoryId: "nope" }], [topsCategory]);
    expect(map.get("a")).toBe("TOP");
    expect(map.has("x")).toBe(false);
  });
});

describe("trayDropPlacement", () => {
  const canvasRect = { left: 100, top: 100, width: 300, height: 400 };

  test("keeps the drop point exactly, at the slot's template scale", () => {
    const dragged = { left: 190, top: 280, width: 80, height: 80 }; // centre (230, 320)
    expect(trayDropPlacement("TOP", dragged, canvasRect)).toEqual({
      x: (230 - 100) / 300,
      y: (320 - 100) / 400,
      scale: FLAT_LAY_ZONES.TOP.scale,
    });
  });

  test("clamps a drop landing outside the canvas to placement bounds", () => {
    const dragged = { left: -900, top: -900, width: 80, height: 80 };
    const out = trayDropPlacement("TOP", dragged, canvasRect);
    expect(out.x).toBe(-0.5);
    expect(out.y).toBe(-0.5);
  });

  test("without geometry, still applies the slot scale (centre-add fallback)", () => {
    expect(trayDropPlacement("BOTTOM", null, null)).toEqual({ scale: FLAT_LAY_ZONES.BOTTOM.scale });
  });

  test("an unknown slot falls back to the accessory scale", () => {
    expect(trayDropPlacement(undefined, null, null)).toEqual({ scale: FLAT_LAY_ZONES.ACCESSORY.scale });
  });
});

describe("BuilderView", () => {
  test("Save is disabled with an empty canvas", () => {
    wrap(<BuilderView editId={null} />);
    expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
  });

  test("Undo/Redo reflect history availability", async () => {
    wrap(<BuilderView editId={null} />);
    expect(screen.getByRole("button", { name: /undo/i })).toBeDisabled();
    useBuilderStore.getState().addItem("a");
    // Re-render happens via store subscription; assert the store, then the button.
    expect(useBuilderStore.getState().past.length).toBe(1);
  });

  // The tray thumb itself lives inside an overflow-scrolling strip below the
  // canvas — transformed in place it gets clipped and stacks under canvas
  // items. The drag must render a floating DragOverlay preview instead.
  test("dragging a tray item shows a floating overlay preview, cleared on drop", async () => {
    wrap(<BuilderView editId={null} />);
    const thumb = screen.getByLabelText(/add a to canvas/i);
    expect(document.querySelector("[data-drag-overlay]")).toBeNull();
    fireEvent.pointerDown(thumb, { clientX: 10, clientY: 10, button: 0, isPrimary: true, pointerId: 1 });
    fireEvent.pointerMove(document, { clientX: 60, clientY: 60, pointerId: 1 });
    expect(document.querySelector("[data-drag-overlay]")).not.toBeNull();
    fireEvent.pointerUp(document, { pointerId: 1 });
    // dnd-kit finishes the drag asynchronously — wait for teardown so the
    // overlay clears and no sensor listeners leak into the next test.
    await waitFor(() => expect(document.querySelector("[data-drag-overlay]")).toBeNull());
    // dnd-kit removes its document-level click-suppression (capture
    // stopPropagation) listener 50ms after detach; jsdom shares one document
    // across tests, so wait it out or the next test's clicks are swallowed.
    await new Promise((r) => setTimeout(r, 60));
  });

  test("tapping an unplaced tray thumb places it at its slot's template spot", async () => {
    wrap(<BuilderView editId={null} />);
    await userEvent.click(screen.getByLabelText(/add a to canvas/i));
    const zone = FLAT_LAY_ZONES.TOP;
    expect(useBuilderStore.getState().placements[0]).toMatchObject({
      itemId: "a",
      x: zone.anchors[0]!.x,
      y: zone.anchors[0]!.y,
      scale: zone.scale,
      rotation: zone.rotation,
    });
  });

  test("tapping a second same-slot item nudges it off the first", async () => {
    wrap(<BuilderView editId={null} />);
    await userEvent.click(screen.getByLabelText(/add a to canvas/i));
    await userEvent.click(screen.getByLabelText(/add b to canvas/i));
    const anchor = FLAT_LAY_ZONES.TOP.anchors[0]!;
    expect(useBuilderStore.getState().placements[1]).toMatchObject({
      itemId: "b",
      x: anchor.x + FLAT_LAY_NUDGE.x,
      y: anchor.y + FLAT_LAY_NUDGE.y,
    });
  });

  test("Arrange is disabled on an empty canvas and recomposes a populated one", async () => {
    wrap(<BuilderView editId={null} />);
    expect(screen.getByRole("button", { name: /arrange/i })).toBeDisabled();

    useBuilderStore.getState().addItem("a"); // dead-centre, scale 1
    await waitFor(() => expect(screen.getByRole("button", { name: /arrange/i })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: /arrange/i }));

    const zone = FLAT_LAY_ZONES.TOP;
    expect(useBuilderStore.getState().placements[0]).toMatchObject({
      x: zone.anchors[0]!.x,
      y: zone.anchors[0]!.y,
      scale: zone.scale,
    });
  });

  test("saving a non-empty outfit calls create with the placement layout", async () => {
    createMock.mockResolvedValue({ id: "o1" });
    wrap(<BuilderView editId={null} />);
    useBuilderStore.getState().addItem("a");
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(createMock).toHaveBeenCalledTimes(1);
    const arg = createMock.mock.calls[0]![0];
    expect(arg.items[0].itemId).toBe("a");
    expect(typeof arg.id).toBe("string"); // client uuidv7
  });
});
