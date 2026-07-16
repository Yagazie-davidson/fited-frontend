import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { Tray } from "./tray";
import { useBuilderStore } from "./store";
import type { ClothingItem } from "@/lib/wardrobe-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function item(id: string, status: ClothingItem["status"] = "READY"): ClothingItem {
  return {
    id, userId: "u", categoryId: "c", name: id, brand: null, notes: null,
    seasons: [], occasions: [], formality: 3, pattern: "SOLID", isFavorite: false,
    wearCount: 0, lastWornAt: null, status, processingError: null,
    originalPublicId: "w/u/orig/x", cutoutPublicId: `w/u/cut/${id}`, dominantHex: "#333",
    deletedAt: null, createdAt: "", updatedAt: "",
  };
}

afterEach(() => useBuilderStore.getState().reset());

// Match the builder's sensor config: without the 6px activation distance a
// bare pointerdown starts a drag immediately and dnd-kit suppresses the click
// that tap-to-add depends on.
function Dnd({ children }: { children: React.ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  return <DndContext sensors={sensors}>{children}</DndContext>;
}

describe("Tray", () => {
  test("shows a draggable handle per READY item", () => {
    render(
      <Dnd>
        <Tray items={[item("a"), item("b")]} onAdd={vi.fn()} />
      </Dnd>,
    );
    expect(screen.getByLabelText(/add a to canvas/i)).toBeTruthy();
    expect(screen.getByLabelText(/add b to canvas/i)).toBeTruthy();
  });

  test("tapping an unplaced thumb fires onAdd with the item id", async () => {
    const onAdd = vi.fn();
    render(
      <Dnd>
        <Tray items={[item("a")]} onAdd={onAdd} />
      </Dnd>,
    );
    const { default: userEvent } = await import("@testing-library/user-event");
    await userEvent.click(screen.getByLabelText(/add a to canvas/i));
    expect(onAdd).toHaveBeenCalledWith("a");
  });

  test("an already-placed item is marked as added and taps do nothing", async () => {
    useBuilderStore.getState().addItem("a");
    const onAdd = vi.fn();
    render(
      <Dnd>
        <Tray items={[item("a")]} onAdd={onAdd} />
      </Dnd>,
    );
    const placedThumb = screen.getByLabelText(/a is already on the canvas/i);
    const { default: userEvent } = await import("@testing-library/user-event");
    await userEvent.click(placedThumb);
    expect(onAdd).not.toHaveBeenCalled();
  });

  test("empty wardrobe renders a hint", () => {
    render(
      <Dnd>
        <Tray items={[]} onAdd={vi.fn()} />
      </Dnd>,
    );
    expect(screen.getByText(/no items|add clothes|wardrobe is empty/i)).toBeTruthy();
  });
});
