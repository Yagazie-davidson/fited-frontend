import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DndContext } from "@dnd-kit/core";
import { Canvas } from "./canvas";
import { useBuilderStore } from "./store";
import type { OutfitItemFacts } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function facts(id: string): OutfitItemFacts {
  return {
    id,
    name: id,
    categoryId: "c",
    originalPublicId: `w/u/orig/${id}`,
    cutoutPublicId: `w/u/cut/${id}`,
    dominantHex: "#333",
    status: "READY",
    deletedAt: null,
  };
}

afterEach(() => useBuilderStore.getState().reset());

describe("Canvas", () => {
  test("renders an empty-state hint when there are no placements", () => {
    render(
      <DndContext>
        <Canvas facts={new Map()} />
      </DndContext>,
    );
    expect(screen.getByText(/drag items|add pieces|start/i)).toBeTruthy();
  });

  // §6: cutout photography reads as content on a light ground — the canvas is
  // paper-white in both themes (theme-invariant token) and floats on an
  // ambient shadow instead of sitting in a hairline box.
  test("the canvas surface is paper-white with an ambient shadow, not a bordered panel", () => {
    const { container } = render(
      <DndContext>
        <Canvas facts={new Map()} />
      </DndContext>,
    );
    const box = container.querySelector("[data-canvas-box]") as HTMLElement;
    expect(box.className).toContain("bg-surface-canvas");
    expect(box.className).toContain("shadow-ambient");
    expect(box.className).not.toContain("border-border-hairline");
  });

  test("renders one CanvasItem per placement", () => {
    useBuilderStore.getState().addItem("a");
    useBuilderStore.getState().addItem("b");
    const { container } = render(
      <DndContext>
        <Canvas facts={new Map([["a", facts("a")], ["b", facts("b")]])} />
      </DndContext>,
    );
    expect(container.querySelectorAll("[data-canvas-item]").length).toBe(2);
  });
});
