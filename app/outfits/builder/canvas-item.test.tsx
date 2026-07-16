import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CanvasItem } from "./canvas-item";
import type { Placement } from "./store";
import type { OutfitItemFacts } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img
// (className forwarded — the cutout depth-shadow rule is asserted on it).
vi.mock("next/image", () => ({
  default: ({ alt, className }: { alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
    <img alt={alt} className={className} />
  ),
}));

const placement: Placement = { itemId: "a", x: 0.5, y: 0.5, scale: 1, rotation: 0, zIndex: 0 };
const facts: OutfitItemFacts = {
  id: "a",
  name: "Blue shirt",
  categoryId: "c",
  originalPublicId: "w/u/orig/a",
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
  // In the app the item always sits inside the canvas box; the resize/rotate
  // handles locate it via closest("[data-canvas-box]").
  return {
    props,
    ...render(
      <div data-canvas-box>
        <CanvasItem {...props} />
      </div>,
    ),
  };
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

  test("a READY item with no cutout yet falls back to the original image instead of showing missing", () => {
    const { container } = renderItem({ facts: { ...facts, cutoutPublicId: null } });
    expect(screen.queryByText(/missing/i)).toBeNull();
    // The image is decorative (alt="") inside the labelled button, so it has
    // no img role — query the element directly.
    expect(container.querySelector("img")).not.toBeNull();
  });

  // Resize/rotate must not hammer the store per pointermove (history churn +
  // full-canvas re-renders read as drag lag); the gesture animates locally and
  // commits exactly once, on release.
  test("a resize-handle drag commits one transform, on pointer release", () => {
    const onTransform = vi.fn();
    renderItem({ selected: true, onTransform });
    const handle = screen.getByRole("button", { name: /resize/i });
    fireEvent.pointerDown(handle, { clientX: 150, clientY: 200 });
    fireEvent.pointerMove(window, { clientX: 260, clientY: 340 });
    fireEvent.pointerMove(window, { clientX: 280, clientY: 360 });
    fireEvent.pointerUp(window);
    expect(onTransform).toHaveBeenCalledTimes(1);
    expect(onTransform.mock.calls[0]![0]).toHaveProperty("scale");
  });

  test("a handle press without movement commits nothing", () => {
    const { props } = renderItem({ selected: true });
    fireEvent.pointerDown(screen.getByRole("button", { name: /rotate/i }), { clientX: 150, clientY: 250 });
    fireEvent.pointerUp(window);
    expect(props.onTransform).not.toHaveBeenCalled();
  });

  // §6: the depth drop-shadow follows a cutout's alpha contour; under an
  // opaque original-photo rectangle it reads wrong, so the fallback skips it.
  test("a cutout carries the depth shadow; the original-photo fallback doesn't", () => {
    const withCutout = renderItem();
    expect(withCutout.container.querySelector("img")!.className).toContain("drop-shadow-cutout");
    withCutout.unmount();

    const fallback = renderItem({ facts: { ...facts, cutoutPublicId: null } });
    expect(fallback.container.querySelector("img")!.className).not.toContain("drop-shadow-cutout");
  });

  // §6: selection chrome slims to a 1px accent hairline on the white canvas.
  test("selection outline is a 1px hairline, not a 2px ring", () => {
    renderItem({ selected: true });
    const itemButton = screen.getByRole("button", { name: /blue shirt/i });
    expect(itemButton.className).toContain("ring-1");
    expect(itemButton.className).not.toContain("ring-2");
  });

  // The item's transform must keep its own-centre anchoring alongside
  // scale/rotate — Framer owns the transform now, so the centering has to
  // survive Framer's generated string (a raw style.transform gets clobbered
  // the moment a drag starts, which is what made items jump off-position).
  test("renders centred with scale and rotation composed into one transform", () => {
    const { container } = render(
      <CanvasItem
        placement={{ ...placement, scale: 2, rotation: 45 }}
        facts={facts}
        box={{ width: 300, height: 400 }}
        selected={false}
        reducedMotion={true}
        onSelect={vi.fn()}
        onMove={vi.fn()}
        onTransform={vi.fn()}
        onRemove={vi.fn()}
        onForward={vi.fn()}
        onBackward={vi.fn()}
      />,
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.style.transform).toContain("translate(-50%, -50%)");
    expect(el.style.transform).toContain("scale(2)");
    expect(el.style.transform).toContain("45deg");
  });
});
