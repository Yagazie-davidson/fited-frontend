import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CanvasItem } from "./canvas-item";
import type { Placement } from "./store";
import type { OutfitItemFacts } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const placement: Placement = { itemId: "a", x: 0.5, y: 0.5, scale: 1, rotation: 0, zIndex: 0 };
const facts: OutfitItemFacts = {
  id: "a",
  name: "Blue shirt",
  categoryId: "c",
  cutoutPublicId: "w/u/cut/a",
  dominantHex: "#223344",
  status: "READY",
  deletedAt: null,
};

function renderItem(over: Partial<React.ComponentProps<typeof CanvasItem>> = {}) {
  const props = {
    placement,
    facts,
    box: { width: 300, height: 400 },
    selected: false,
    reducedMotion: true,
    onSelect: vi.fn(),
    onMove: vi.fn(),
    onTransform: vi.fn(),
    onRemove: vi.fn(),
    onForward: vi.fn(),
    onBackward: vi.fn(),
    ...over,
  };
  return { props, ...render(<CanvasItem {...props} />) };
}

describe("CanvasItem", () => {
  test("selecting fires onSelect", async () => {
    const { props } = renderItem();
    await userEvent.click(screen.getByRole("button", { name: /blue shirt/i }));
    expect(props.onSelect).toHaveBeenCalled();
  });

  test("selected item exposes remove + layer controls that fire their handlers", async () => {
    const { props } = renderItem({ selected: true });
    await userEvent.click(screen.getByRole("button", { name: /remove/i }));
    await userEvent.click(screen.getByRole("button", { name: /bring forward/i }));
    await userEvent.click(screen.getByRole("button", { name: /send backward/i }));
    expect(props.onRemove).toHaveBeenCalled();
    expect(props.onForward).toHaveBeenCalled();
    expect(props.onBackward).toHaveBeenCalled();
  });

  test("an unselected item hides its edit controls", () => {
    renderItem({ selected: false });
    expect(screen.queryByRole("button", { name: /remove/i })).toBeNull();
  });
});
