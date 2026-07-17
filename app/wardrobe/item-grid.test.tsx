import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ItemGrid, type GridEntry } from "./item-grid";
import type { Category, ClothingItem } from "@/lib/wardrobe-types";
import { expectNoAxeViolations } from "@/lib/test/axe";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function category(id: string, name: string, sortOrder: number): Category {
  return {
    id,
    slug: name.toLowerCase(),
    name,
    layerSlot: "TOP",
    sortOrder,
    createdAt: "",
    updatedAt: "",
  };
}

function item(id: string, categoryId: string, overrides: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id,
    userId: "u",
    categoryId,
    name: `Item ${id}`,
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
    originalPublicId: "w/u/orig/x",
    cutoutPublicId: "w/u/cut/x",
    dominantHex: "#334455",
    deletedAt: null,
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

const shirts = category("c-shirts", "Shirts", 1);
const trousers = category("c-trousers", "Trousers", 2);
const shoes = category("c-shoes", "Shoes", 3);

function entriesOf(...items: ClothingItem[]): GridEntry[] {
  return items.map((i) => ({ item: i }));
}

describe("ItemGrid", () => {
  test("renders one section per non-empty category, in sortOrder, omitting empty ones", () => {
    render(
      <ItemGrid
        entries={entriesOf(item("2", "c-trousers"), item("1", "c-shirts"))}
        categories={[shoes, trousers, shirts]}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    // Archive headers: category name + count; sorted by sortOrder, Shoes
    // omitted (empty).
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Shirts (1)", "Trousers (1)"]);
  });

  test("clicking a tile opens that item", async () => {
    const onOpen = vi.fn();
    const u = userEvent.setup();
    render(
      <ItemGrid entries={entriesOf(item("1", "c-shirts"))} categories={[shirts]} onOpen={onOpen} onRetry={vi.fn()} />,
    );

    await u.click(screen.getByRole("button", { name: /Shirts: Item 1, ready/i }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
  });

  test("a FAILED tile offers Retry that calls onRetry without opening the item", async () => {
    const onOpen = vi.fn();
    const onRetry = vi.fn();
    const u = userEvent.setup();
    render(
      <ItemGrid
        entries={entriesOf(item("9", "c-shirts", { status: "FAILED", cutoutPublicId: null }))}
        categories={[shirts]}
        onOpen={onOpen}
        onRetry={onRetry}
      />,
    );

    await u.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ id: "9" }));
    expect(onOpen).not.toHaveBeenCalled();
  });

  test("grouped={false} renders one flat list in entry order, without category headings", () => {
    render(
      <ItemGrid
        entries={entriesOf(item("2", "c-trousers"), item("1", "c-shirts"))}
        categories={[shoes, trousers, shirts]}
        grouped={false}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.queryAllByRole("heading", { level: 2 })).toEqual([]);
    const labels = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    // Server order preserved (trousers item first), not category sortOrder.
    expect(labels).toEqual(["Trousers: Item 2, ready", "Shirts: Item 1, ready"]);
  });

  test("the heart toggles a favourite without opening the item", async () => {
    const onOpen = vi.fn();
    const onToggleFavorite = vi.fn();
    const u = userEvent.setup();
    render(
      <ItemGrid
        entries={entriesOf(item("1", "c-shirts", { isFavorite: true }))}
        categories={[shirts]}
        onOpen={onOpen}
        onRetry={vi.fn()}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    const heart = screen.getByRole("button", { name: "Remove from favourites" });
    expect(heart).toHaveAttribute("aria-pressed", "true");
    await u.click(heart);
    expect(onToggleFavorite).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
    expect(onOpen).not.toHaveBeenCalled();
  });

  test("optimistic cards never show a heart (no server item to favourite yet)", () => {
    render(
      <ItemGrid
        entries={[{ item: item("p1", "c-shirts", { status: "PROCESSING" }), previewUrl: "blob:x", uploadPercent: 40 }]}
        categories={[shirts]}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
        onToggleFavorite={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /favourites/i })).toBeNull();
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    const { container } = render(
      <ItemGrid
        entries={entriesOf(item("1", "c-shirts"))}
        categories={[shirts]}
        onOpen={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    await expectNoAxeViolations(container);
  });
});
