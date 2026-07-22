import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { GridTile } from "./grid-tile";
import { resetImageLoadCache } from "@/lib/image-load-cache";
import type { ClothingItem } from "@/lib/wardrobe-types";

// next/image needs the browser Image Optimization runtime; render a plain img
// (className/placeholder/onLoad forwarded — the cutout fit/shadow rules and
// the loaded-once blur skip are asserted on it).
vi.mock("next/image", () => ({
  default: ({
    alt,
    className,
    placeholder,
    onLoad,
  }: {
    alt: string;
    className?: string;
    placeholder?: string;
    onLoad?: () => void;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
    <img
      alt={alt}
      className={className}
      data-placeholder={placeholder ?? "empty"}
      onLoad={onLoad}
    />
  ),
}));

afterEach(() => {
  resetImageLoadCache();
});

function item(overrides: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id: "i1",
    userId: "u",
    categoryId: "c",
    name: "White shirt",
    brand: null,
    notes: null,
    seasons: [],
    occasions: [],
    formality: 3,
    pattern: "SOLID",
    isFavorite: false,
    wearCount: 0,
    lastWornAt: null,
    status: "READY",
    processingError: null,
    originalPublicId: "w/u/orig/i1",
    cutoutPublicId: "w/u/cut/i1",
    dominantHex: "#334455",
    deletedAt: null,
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

function tileButton(container: HTMLElement): HTMLElement {
  return container.querySelector("button[aria-label]") as HTMLElement;
}

describe("GridTile", () => {
  // A cutout is a transparent PNG of just the garment; the tile must not paint
  // the detected dominant colour behind it — the item sits directly on the
  // app's own surface ("clear background").
  test("a cutout renders on a clear tile, contained, with the depth shadow", () => {
    const { container } = render(
      <GridTile item={item()} label="White shirt" onOpen={vi.fn()} />,
    );

    expect(tileButton(container).style.backgroundColor).toBe("");
    const img = container.querySelector("img")!;
    expect(img.className).toContain("object-contain");
    expect(img.className).toContain("drop-shadow-cutout");
    expect(img.className).not.toContain("object-cover");
  });

  // Original-photo fallback (READY, no cutout — flag-off/backfill-pending
  // items): the opaque photo fills the tile as before; no cutout shadow, and
  // the dominant colour stays as the streaming placeholder underneath.
  test("the original-photo fallback keeps full-bleed cover and the colour placeholder", () => {
    const { container } = render(
      <GridTile item={item({ cutoutPublicId: null })} label="White shirt" onOpen={vi.fn()} />,
    );

    expect(tileButton(container).style.backgroundColor).not.toBe("");
    const img = container.querySelector("img")!;
    expect(img.className).toContain("object-cover");
    expect(img.className).not.toContain("drop-shadow-cutout");
  });

  // Still-processing items have no image at all; the dominant colour block is
  // the placeholder (spec §7) and must survive.
  test("a processing item keeps its dominant-colour placeholder", () => {
    const { container } = render(
      <GridTile
        item={item({ status: "PROCESSING", cutoutPublicId: null })}
        label="White shirt"
        onOpen={vi.fn()}
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(tileButton(container).style.backgroundColor).not.toBe("");
  });

  // Owner direction 2026-07-17: no card UI — the garment sits straight on the
  // gallery-white app surface. The tile root must not paint an elevated
  // background or hairline border, and the caption strip loses its rule.
  test("the tile has no card chrome", () => {
    const { container } = render(
      <GridTile item={item()} label="White shirt" caption="Shirts" onOpen={vi.fn()} />,
    );

    const root = container.firstElementChild!;
    expect(root.className).not.toContain("bg-surface-elevated");
    expect(root.className).not.toContain("border");
    expect(container.querySelector(".border-t")).toBeNull();
  });

  // Archive caption strip (restyle spec §3.2): deterministic display-only
  // item number plus the category name when provided.
  test("shows the archive number and category caption", () => {
    const { getByText } = render(
      <GridTile item={item()} label="White shirt" caption="Shirts" onOpen={vi.fn()} />,
    );

    expect(getByText(/^No\. \d{3}$/)).toBeInTheDocument();
    expect(getByText("Shirts")).toBeInTheDocument();
  });

  // A page switch remounts the tile fresh; without this, a cached cutout
  // would still replay its blur cross-fade every single revisit.
  test("skips the blur placeholder on a remount after the image already loaded once", () => {
    const { container, unmount } = render(
      <GridTile item={item()} label="White shirt" onOpen={vi.fn()} />,
    );
    expect(container.querySelector("img")!.dataset.placeholder).toBe("blur");
    container.querySelector("img")!.dispatchEvent(new Event("load"));
    unmount();

    const { container: remounted } = render(
      <GridTile item={item()} label="White shirt" onOpen={vi.fn()} />,
    );
    expect(remounted.querySelector("img")!.dataset.placeholder).toBe("empty");
  });
});
