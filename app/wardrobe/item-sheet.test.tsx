import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ItemSheet } from "./item-sheet";
import type { ClothingItem } from "@/lib/wardrobe-types";

const updateMutate = vi.fn();
const reprocessMutate = vi.fn();
const toggleFavoriteMutate = vi.fn();
const markWornMutate = vi.fn();
let currentItem: ClothingItem | undefined;

vi.mock("./queries", () => ({
  useItem: () => ({ data: currentItem, isLoading: false }),
  useUpdateItem: () => ({ mutate: updateMutate, isPending: false, isError: false }),
  useReprocessItem: () => ({ mutate: reprocessMutate, isPending: false }),
  useToggleFavorite: () => ({ mutate: toggleFavoriteMutate, isPending: false }),
  useMarkWorn: () => ({ mutate: markWornMutate, isPending: false }),
  useCompatible: () => ({ data: undefined }), // rail renders nothing in these tests
}));

function makeItem(overrides: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id: "i1",
    userId: "u",
    categoryId: "c",
    name: "Oxford shirt",
    brand: "Acme",
    notes: null,
    seasons: ["SUMMER"],
    occasions: ["WORK"],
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
    colors: [
      { id: "col1", itemId: "i1", hex: "#334455", colorFamily: "NAVY", isPrimary: true, createdAt: "", updatedAt: "" },
    ],
    ...overrides,
  };
}

afterEach(() => {
  vi.clearAllMocks();
  currentItem = undefined;
});

describe("ItemSheet", () => {
  test("populates the edit form from the fetched item", () => {
    currentItem = makeItem();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    expect(screen.getByLabelText("Name")).toHaveValue("Oxford shirt");
    expect(screen.getByLabelText("Brand")).toHaveValue("Acme");
  });

  test("saving sends the full field set and a full colours replacement", async () => {
    currentItem = makeItem();
    const onClose = vi.fn();
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={onClose} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    await u.click(screen.getByRole("button", { name: /save changes/i }));

    expect(updateMutate).toHaveBeenCalledTimes(1);
    const payload = updateMutate.mock.calls[0][0];
    expect(payload).toMatchObject({
      name: "Oxford shirt",
      brand: "Acme",
      notes: null,
      seasons: ["SUMMER"],
      occasions: ["WORK"],
      formality: 3,
      pattern: "SOLID",
    });
    // colours are sent as a complete list with exactly one primary (full replace)
    expect(payload.colors).toEqual([{ hex: "#334455", isPrimary: true, colorFamily: "NAVY" }]);
  });

  test("clearing the name sends explicit null to clear it", async () => {
    currentItem = makeItem();
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    await u.clear(screen.getByLabelText("Name"));
    await u.click(screen.getByRole("button", { name: /save changes/i }));

    expect(updateMutate.mock.calls[0][0].name).toBeNull();
  });

  test("deleting hands the item up and closes the sheet", async () => {
    currentItem = makeItem();
    const onDeleted = vi.fn();
    const onClose = vi.fn();
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={onClose} onDeleted={onDeleted} onSelectItem={vi.fn()} />);

    await u.click(screen.getByRole("button", { name: /delete item/i }));

    expect(onDeleted).toHaveBeenCalledWith(expect.objectContaining({ id: "i1" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("a FAILED item shows a calm reprocess affordance that triggers reprocess", async () => {
    currentItem = makeItem({ status: "FAILED", cutoutPublicId: null });
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    await u.click(screen.getByRole("button", { name: /try again/i }));
    expect(reprocessMutate).toHaveBeenCalledTimes(1);
  });

  test("favouriting toggles through the favorite mutation with the flipped value", async () => {
    currentItem = makeItem({ isFavorite: false });
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    const heart = screen.getByRole("button", { name: "Favourite" });
    expect(heart).toHaveAttribute("aria-pressed", "false");
    await u.click(heart);
    expect(toggleFavoriteMutate).toHaveBeenCalledWith({ id: "i1", favorite: true });
  });

  test("a favourited item offers un-favouriting", async () => {
    currentItem = makeItem({ isFavorite: true });
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    const heart = screen.getByRole("button", { name: "Favourited" });
    expect(heart).toHaveAttribute("aria-pressed", "true");
    await u.click(heart);
    expect(toggleFavoriteMutate).toHaveBeenCalledWith({ id: "i1", favorite: false });
  });

  test("mark as worn fires the worn mutation and the summary reflects wear history", async () => {
    currentItem = makeItem({ wearCount: 3, lastWornAt: "2026-07-02T10:00:00.000Z" });
    const u = userEvent.setup();
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    expect(screen.getByText("Worn 3× · last worn 2 Jul")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Mark as worn" }));
    expect(markWornMutate).toHaveBeenCalledWith("i1");
  });

  test("a never-worn item says so plainly", () => {
    currentItem = makeItem({ wearCount: 0, lastWornAt: null });
    render(<ItemSheet itemId="i1" onClose={vi.fn()} onDeleted={vi.fn()} onSelectItem={vi.fn()} />);

    expect(screen.getByText("Not worn yet")).toBeInTheDocument();
  });
});
