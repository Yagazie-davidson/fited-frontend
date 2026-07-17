import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CompatibleRail } from "./compatible-rail";
import type { CompatibleItem } from "@/lib/recommendation-types";
import type { ClothingItem } from "@/lib/wardrobe-types";

// next/image needs the browser Image Optimization runtime; render a plain img
// (className forwarded — the cutout depth-shadow rule is asserted on it).
vi.mock("next/image", () => ({
  default: ({ alt, className }: { alt: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
    <img alt={alt} className={className} />
  ),
}));

let railState: { data: CompatibleItem[] | undefined; isLoading?: boolean; isError?: boolean } = {
  data: undefined,
};
vi.mock("./queries", () => ({
  useCompatible: () => railState,
}));

function item(id: string, overrides: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id,
    userId: "u",
    categoryId: "c",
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
    originalPublicId: `w/u/orig/${id}`,
    cutoutPublicId: `w/u/cut/${id}`,
    dominantHex: "#334455",
    deletedAt: null,
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

afterEach(() => {
  railState = { data: undefined };
});

describe("CompatibleRail", () => {
  test("renders nothing while loading, on error, when empty, or without an item", () => {
    railState = { data: undefined, isLoading: true };
    const { container, rerender } = render(<CompatibleRail itemId="i1" onSelectItem={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();

    railState = { data: undefined, isError: true };
    rerender(<CompatibleRail itemId="i1" onSelectItem={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();

    railState = { data: [] };
    rerender(<CompatibleRail itemId="i1" onSelectItem={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();

    railState = { data: undefined };
    rerender(<CompatibleRail itemId={null} onSelectItem={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  test("renders the mono header and a tile per compatible item with its top reason", () => {
    railState = {
      data: [
        { item: item("i2"), score: 0.9, reasons: ["A classic pairing.", "Matched formality."] },
        { item: item("i3"), score: 0.8, reasons: ["Neutrals go with everything."] },
      ],
    };
    render(<CompatibleRail itemId="i1" onSelectItem={vi.fn()} />);

    expect(screen.getByText("Goes well with")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText("A classic pairing.")).toBeInTheDocument();
    expect(screen.getByText("Neutrals go with everything.")).toBeInTheDocument();
    expect(screen.queryByText("Matched formality.")).not.toBeInTheDocument(); // only the top reason
  });

  test("cutouts render object-contain with the depth shadow; flag-off originals render object-cover", () => {
    railState = {
      data: [
        { item: item("i2"), score: 0.9, reasons: [] },
        { item: item("i3", { cutoutPublicId: null }), score: 0.8, reasons: [] },
      ],
    };
    render(<CompatibleRail itemId="i1" onSelectItem={vi.fn()} />);

    const cutout = screen.getByAltText("Item i2");
    expect(cutout.className).toContain("object-contain");
    expect(cutout.className).toContain("drop-shadow-cutout");
    const original = screen.getByAltText("Item i3");
    expect(original.className).toContain("object-cover");
    expect(original.className).not.toContain("drop-shadow-cutout");
  });

  test("tapping a tile selects that item", async () => {
    const onSelectItem = vi.fn();
    railState = { data: [{ item: item("i2"), score: 0.9, reasons: [] }] };
    render(<CompatibleRail itemId="i1" onSelectItem={onSelectItem} />);

    await userEvent.click(screen.getByRole("button"));
    expect(onSelectItem).toHaveBeenCalledWith("i2");
  });
});
