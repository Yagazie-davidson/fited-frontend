import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OutfitsView } from "./outfits-view";
import type { Outfit } from "@/lib/outfit-types";
import { expectNoAxeViolations } from "@/lib/test/axe";

// The For-you tab has its own test file (for-you.test.tsx); stub it here so
// this view test doesn't need the suggestions/categories mocks.
vi.mock("./for-you", () => ({
  ForYou: () => <div data-testid="for-you" />,
}));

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
    // Mono meta line: unworn outfits read "Unworn".
    expect(screen.getAllByText("Unworn")).toHaveLength(2);
  });

  test("the tab row switches between the saved grid and For you", async () => {
    state.data = {
      pages: [{ outfits: [outfit("a", "Friday")], nextCursor: null }],
      pageParams: [undefined],
    };
    render(<OutfitsView />);

    // Default: saved grid, no For-you content.
    expect(screen.getByText("Friday")).toBeTruthy();
    expect(screen.queryByTestId("for-you")).toBeNull();
    expect(screen.getByRole("button", { name: "Saved" })).toHaveAttribute("aria-current", "page");

    await userEvent.click(screen.getByRole("button", { name: "For you" }));
    expect(screen.getByTestId("for-you")).toBeTruthy();
    expect(screen.queryByText("Friday")).toBeNull();
    expect(screen.getByRole("button", { name: "For you" })).toHaveAttribute("aria-current", "page");

    await userEvent.click(screen.getByRole("button", { name: "Saved" }));
    expect(screen.getByText("Friday")).toBeTruthy();
    expect(screen.queryByTestId("for-you")).toBeNull();
  });
});

describe("accessibility", () => {
  test("has no axe violations with outfits rendered", async () => {
    state.data = { pages: [{ outfits: [outfit("o1", "Monday")], nextCursor: null }], pageParams: [undefined] };
    const { container } = render(<OutfitsView />);
    await expectNoAxeViolations(container);
  });
});
