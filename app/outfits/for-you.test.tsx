import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ForYou, suggestionPlacements } from "./for-you";
import { buildSlotMap } from "@/lib/slot-map";
import { FLAT_LAY_ZONES } from "@/lib/outfit-layout";
import type { OutfitSuggestion } from "@/lib/recommendation-types";
import type { Category, ClothingItem } from "@/lib/wardrobe-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const categories: Category[] = [
  { id: "c-top", slug: "shirts", name: "Shirts", layerSlot: "TOP", sortOrder: 0, createdAt: "", updatedAt: "" },
  { id: "c-bottom", slug: "trousers", name: "Trousers", layerSlot: "BOTTOM", sortOrder: 1, createdAt: "", updatedAt: "" },
  { id: "c-shoe", slug: "shoes", name: "Shoes", layerSlot: "FOOTWEAR", sortOrder: 2, createdAt: "", updatedAt: "" },
];

function item(id: string, categoryId: string): ClothingItem {
  return {
    id, userId: "u", categoryId, name: id, brand: null, notes: null,
    seasons: [], occasions: [], formality: 3, pattern: "SOLID", isFavorite: false,
    wearCount: 0, lastWornAt: null, status: "READY", processingError: null,
    originalPublicId: `w/u/orig/${id}`, cutoutPublicId: `w/u/cut/${id}`, dominantHex: "#333",
    deletedAt: null, createdAt: "", updatedAt: "",
  };
}

function suggestion(hash: string, items: ClothingItem[]): OutfitSuggestion {
  return { hash, score: 0.9, items, reasons: ["A classic pairing.", "Matched formality."] };
}

const suggestionsState = {
  data: undefined as OutfitSuggestion[] | undefined,
  isLoading: false,
  isError: false,
};
const createMutate = vi.fn();
const dismissMutate = vi.fn();
const removeFromCache = vi.fn();
const refetch = vi.fn();

vi.mock("./queries", () => ({
  useSuggestions: () => ({ ...suggestionsState, refetch }),
  useCreateOutfit: () => ({ mutate: createMutate, isPending: false }),
  useDismissSuggestion: () => ({ mutate: dismissMutate }),
  removeSuggestionFromCache: (...args: unknown[]) => removeFromCache(...args),
}));

vi.mock("@/app/wardrobe/queries", () => ({
  useCategories: () => ({ data: categories }),
}));

afterEach(() => {
  vi.clearAllMocks();
  suggestionsState.data = undefined;
  suggestionsState.isLoading = false;
  suggestionsState.isError = false;
});

// SuggestionCard reads the real QueryClient (for removeSuggestionFromCache).
function renderForYou() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <ForYou />
    </QueryClientProvider>,
  );
}

const HASH_A = "a".repeat(64);
const HASH_B = "b".repeat(64);
const CORE = [item("i1", "c-top"), item("i2", "c-bottom"), item("i3", "c-shoe")];

describe("suggestionPlacements", () => {
  test("lays items out on the flat-lay template by slot", () => {
    const placements = suggestionPlacements(CORE, buildSlotMap(CORE, categories));
    const byId = new Map(placements.map((p) => [p.itemId, p]));
    expect(byId.get("i1")).toMatchObject({
      x: FLAT_LAY_ZONES.TOP.anchors[0]!.x,
      y: FLAT_LAY_ZONES.TOP.anchors[0]!.y,
      scale: FLAT_LAY_ZONES.TOP.scale,
    });
    expect(byId.get("i3")!.rotation).toBe(FLAT_LAY_ZONES.FOOTWEAR.rotation);
  });
});

describe("ForYou", () => {
  test("renders a preview card with flat-lay layers and top reasons per suggestion", () => {
    suggestionsState.data = [suggestion(HASH_A, CORE)];
    const { container } = renderForYou();

    expect(container.querySelectorAll("[data-suggestion]")).toHaveLength(1);
    expect(container.querySelectorAll("[data-outfit-layer]")).toHaveLength(3);
    expect(screen.getByText("A classic pairing.")).toBeInTheDocument();
    expect(screen.getByText("Matched formality.")).toBeInTheDocument();
  });

  test("Save creates a real outfit with the flat-lay placements and drops the card on success", async () => {
    suggestionsState.data = [suggestion(HASH_A, CORE)];
    createMutate.mockImplementation((_input, opts?: { onSuccess?: () => void }) => opts?.onSuccess?.());
    renderForYou();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(createMutate).toHaveBeenCalledTimes(1);
    const input = createMutate.mock.calls[0]![0] as { id: string; items: unknown };
    expect(input.id).toMatch(/^[0-9a-f-]{36}$/); // fresh UUID v7 (idempotent create)
    expect(input.items).toEqual(suggestionPlacements(CORE, buildSlotMap(CORE, categories)));
    expect(removeFromCache).toHaveBeenCalledWith(expect.anything(), HASH_A);
  });

  test("Dismiss fires the optimistic dismiss mutation with the hash", async () => {
    suggestionsState.data = [suggestion(HASH_A, CORE), suggestion(HASH_B, CORE)];
    renderForYou();

    await userEvent.click(screen.getAllByRole("button", { name: "Dismiss" })[0]!);
    expect(dismissMutate).toHaveBeenCalledWith(HASH_A);
  });

  test("loading shows skeletons; error shows retry; empty shows the terse empty state", async () => {
    const client = new QueryClient();
    const wrapped = (
      <QueryClientProvider client={client}>
        <ForYou />
      </QueryClientProvider>
    );
    suggestionsState.isLoading = true;
    const { container, rerender } = render(wrapped);
    expect(container.querySelectorAll(".dw-shimmer")).toHaveLength(3);

    suggestionsState.isLoading = false;
    suggestionsState.isError = true;
    rerender(
      <QueryClientProvider client={client}>
        <ForYou />
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(refetch).toHaveBeenCalled();

    suggestionsState.isError = false;
    suggestionsState.data = [];
    rerender(
      <QueryClientProvider client={client}>
        <ForYou />
      </QueryClientProvider>,
    );
    expect(screen.getByText("Not enough pieces yet.")).toBeInTheDocument();
  });
});
