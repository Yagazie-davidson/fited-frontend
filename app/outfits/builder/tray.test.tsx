import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DndContext } from "@dnd-kit/core";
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

describe("Tray", () => {
  test("shows a draggable handle per READY item", () => {
    render(
      <DndContext>
        <Tray items={[item("a"), item("b")]} />
      </DndContext>,
    );
    expect(screen.getByLabelText(/add a to canvas/i)).toBeTruthy();
    expect(screen.getByLabelText(/add b to canvas/i)).toBeTruthy();
  });

  test("an already-placed item is marked as added", () => {
    useBuilderStore.getState().addItem("a");
    render(
      <DndContext>
        <Tray items={[item("a")]} />
      </DndContext>,
    );
    expect(screen.getByLabelText(/a is already on the canvas/i)).toBeTruthy();
  });

  test("empty wardrobe renders a hint", () => {
    render(
      <DndContext>
        <Tray items={[]} />
      </DndContext>,
    );
    expect(screen.getByText(/no items|add clothes|wardrobe is empty/i)).toBeTruthy();
  });
});
