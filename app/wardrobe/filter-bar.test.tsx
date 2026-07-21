import { afterEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FilterBar, SEARCH_DEBOUNCE_MS, sheetFacetCount } from "./filter-bar";
import type { Category, ItemFilters } from "@/lib/wardrobe-types";

// Keep the real normalizeFilters (sheetFacetCount depends on it); only the
// brands query is stubbed — no QueryClient in these tests.
vi.mock("./queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./queries")>()),
  useBrands: () => ({ data: ["Acme", "Zara"] }),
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

const categories = [category("c-shirts", "Shirts", 1), category("c-trousers", "Trousers", 2)];

function renderBar(filters: ItemFilters = {}, onChange = vi.fn()) {
  render(<FilterBar filters={filters} onChange={onChange} categories={categories} />);
  return onChange;
}

async function openSheet(u: ReturnType<typeof userEvent.setup>) {
  await u.click(screen.getByRole("button", { name: /^Filters/ }));
  return screen.getByRole("dialog", { name: "Filters" });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("sheetFacetCount", () => {
  test("counts the sheet facets, not search/category/favourites", () => {
    expect(sheetFacetCount({})).toBe(0);
    expect(sheetFacetCount({ q: "linen", categoryId: "c1", favorite: true })).toBe(0);
    expect(
      sheetFacetCount({
        colorFamilies: ["NAVY"],
        seasons: ["SUMMER"],
        occasions: ["WORK"],
        formality: [3],
        brand: "Acme",
      }),
    ).toBe(5);
    // Emptied-out arrays are inactive, not a facet.
    expect(sheetFacetCount({ colorFamilies: [], seasons: ["WINTER"] })).toBe(1);
  });

  test("a non-default sort counts too, since Sort has no top-level control of its own", () => {
    expect(sheetFacetCount({ sort: "newest" })).toBe(0);
    expect(sheetFacetCount({ sort: "most_worn" })).toBe(1);
  });
});

describe("FilterBar", () => {
  test("search is debounced: q fires once, after the debounce window", () => {
    vi.useFakeTimers();
    const onChange = renderBar();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search your wardrobe" }), {
      target: { value: "  linen shirt " },
    });

    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ q: "linen shirt" }); // trimmed
  });

  test("clearing the search text drops q from the filters", () => {
    vi.useFakeTimers();
    const onChange = renderBar({ q: "linen" });

    fireEvent.change(screen.getByRole("searchbox", { name: "Search your wardrobe" }), {
      target: { value: "" },
    });
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(onChange).toHaveBeenCalledWith({ q: undefined });
  });

  test("a category chip selects, and clicking it again deselects", async () => {
    const u = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<FilterBar filters={{}} onChange={onChange} categories={categories} />);

    await u.click(screen.getByRole("button", { name: "Shirts" }));
    expect(onChange).toHaveBeenCalledWith({ categoryId: "c-shirts" });

    onChange.mockClear();
    // Re-render as the parent would after the selection landed.
    rerender(<FilterBar filters={{ categoryId: "c-shirts" }} onChange={onChange} categories={categories} />);
    const selectedShirts = screen.getByRole("button", { name: "Shirts" });
    expect(selectedShirts).toHaveAttribute("aria-pressed", "true");
    // Active chips invert to ink (archive restyle).
    expect(selectedShirts.className).toContain("bg-accent");
    await u.click(selectedShirts);
    expect(onChange).toHaveBeenCalledWith({ categoryId: undefined });
  });

  test("the favourites chip toggles favorite on and off", async () => {
    const u = userEvent.setup();
    const onChange = renderBar({ favorite: true });

    const chip = screen.getByRole("button", { name: "Favourites" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    await u.click(chip);
    expect(onChange).toHaveBeenCalledWith({ favorite: undefined });
  });

  test("changing the sort (inside the Filters sheet) passes it through", async () => {
    const u = userEvent.setup();
    const onChange = vi.fn();
    renderBar({}, onChange);
    await openSheet(u);

    await u.click(screen.getByRole("button", { name: "Most worn" }));
    expect(onChange).toHaveBeenCalledWith({ sort: "most_worn" });
  });

  test("the sheet's facet chips toggle colour, season, occasion, formality and brand", async () => {
    const u = userEvent.setup();
    const onChange = vi.fn();
    const filters: ItemFilters = { q: "linen" };
    renderBar(filters, onChange);
    await openSheet(u);

    await u.click(screen.getByRole("button", { name: "navy" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, colorFamilies: ["NAVY"] });

    await u.click(screen.getByRole("button", { name: "summer" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, seasons: ["SUMMER"] });

    await u.click(screen.getByRole("button", { name: "work" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, occasions: ["WORK"] });

    await u.click(screen.getByRole("button", { name: "Formality 4" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, formality: [4] });

    await u.click(screen.getByRole("button", { name: "Acme" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...filters, brand: "Acme" });
  });

  test("an active facet chip toggles back off", async () => {
    const u = userEvent.setup();
    const onChange = vi.fn();
    renderBar({ colorFamilies: ["NAVY", "RED"], brand: "Acme" }, onChange);
    await openSheet(u);

    const navy = screen.getByRole("button", { name: "navy" });
    expect(navy).toHaveAttribute("aria-pressed", "true");
    await u.click(navy);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ colorFamilies: ["RED"], brand: "Acme" }),
    );

    await u.click(screen.getByRole("button", { name: "Acme" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ brand: undefined }));
  });

  test("the Filters chip shows a count of active sheet facets", () => {
    renderBar({ colorFamilies: ["NAVY"], seasons: ["SUMMER"], q: "linen" });
    const chip = screen.getByRole("button", { name: /^Filters/ });
    expect(chip).toHaveTextContent(/^Filters2$/); // badge shows the facet count
    expect(chip).toHaveAttribute("aria-pressed", "true");
  });

  test("Clear all resets the sheet facets but keeps search, category, favourites and sort", async () => {
    const u = userEvent.setup();
    const onChange = vi.fn();
    renderBar(
      {
        q: "linen",
        categoryId: "c-shirts",
        favorite: true,
        sort: "most_worn",
        colorFamilies: ["NAVY"],
        seasons: ["SUMMER"],
        occasions: ["WORK"],
        formality: [3],
        brand: "Acme",
      },
      onChange,
    );
    await openSheet(u);

    await u.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onChange).toHaveBeenCalledWith({
      q: "linen",
      categoryId: "c-shirts",
      favorite: true,
      sort: "most_worn",
      colorFamilies: undefined,
      seasons: undefined,
      occasions: undefined,
      formality: undefined,
      brand: undefined,
    });
  });

  test("Show items closes the sheet", async () => {
    const u = userEvent.setup();
    renderBar();
    await openSheet(u);

    await u.click(screen.getByRole("button", { name: "Show items" }));
    // AnimatePresence keeps the dialog mounted until the exit animation ends.
    await waitForElementToBeRemoved(() => screen.queryByRole("dialog", { name: "Filters" }));
  });
});
