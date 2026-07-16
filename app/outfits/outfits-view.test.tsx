import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OutfitsView } from "./outfits-view";
import type { Outfit } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function outfit(id: string, name: string | null = null): Outfit {
  return {
    id, userId: "u", name, isFavorite: false, wearCount: 0, lastWornAt: null,
    deletedAt: null, createdAt: "", updatedAt: "", items: [],
  };
}

const state = { data: undefined as unknown, isLoading: false, isError: false, hasNextPage: false };
vi.mock("./queries", () => ({
  useOutfits: () => ({
    data: state.data,
    isLoading: state.isLoading,
    isError: state.isError,
    hasNextPage: state.hasNextPage,
    isFetchingNextPage: false,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
  }),
  flattenOutfits: (d: { pages: { outfits: Outfit[] }[] } | undefined) =>
    d?.pages.flatMap((p) => p.outfits) ?? [],
  useToggleOutfitFavorite: () => ({ mutate: vi.fn() }),
  useOutfit: () => ({ data: undefined }),
  useDuplicateOutfit: () => ({ mutate: vi.fn() }),
  useDeleteOutfit: () => ({ mutate: vi.fn() }),
  useRestoreOutfit: () => ({ mutate: vi.fn() }),
  useUpdateOutfit: () => ({ mutate: vi.fn(), mutateAsync: vi.fn() }),
  useMarkOutfitWorn: () => ({ mutate: vi.fn() }),
}));

describe("OutfitsView", () => {
  test("renders an empty state with a build CTA when there are no outfits", () => {
    state.data = { pages: [{ outfits: [], nextCursor: null }], pageParams: [undefined] };
    render(<OutfitsView />);
    expect(screen.getByRole("heading", { name: /no outfits|build your first|create/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /new outfit|build|create/i })).toHaveAttribute("href", "/outfits/builder");
  });

  test("renders a card per saved outfit", () => {
    state.data = {
      pages: [{ outfits: [outfit("a", "Friday"), outfit("b", "Sunday")], nextCursor: null }],
      pageParams: [undefined],
    };
    render(<OutfitsView />);
    expect(screen.getByText("Friday")).toBeTruthy();
    expect(screen.getByText("Sunday")).toBeTruthy();
    // Mono meta line (restyle spec §3.3): unworn outfits read "New fit".
    expect(screen.getAllByText("New fit")).toHaveLength(2);
  });
});
