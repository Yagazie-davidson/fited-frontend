import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OutfitDetail } from "./outfit-detail";
import type { Outfit } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const outfit: Outfit = {
  id: "o1", userId: "u", name: "Friday", isFavorite: false, wearCount: 2,
  lastWornAt: null, deletedAt: null, createdAt: "", updatedAt: "", items: [],
};

const updateAsync = vi.fn().mockResolvedValue(outfit);
const duplicate = vi.fn();
const del = vi.fn();
const markWorn = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("./queries", () => ({
  useOutfit: (id: string | null) => ({ data: id ? outfit : undefined }),
  useUpdateOutfit: () => ({ mutateAsync: updateAsync, isPending: false }),
  useDuplicateOutfit: () => ({ mutate: duplicate, isPending: false }),
  useDeleteOutfit: () => ({ mutate: del, isPending: false }),
  useMarkOutfitWorn: () => ({ mutate: markWorn, isPending: false }),
}));

afterEach(() => vi.clearAllMocks());

describe("OutfitDetail", () => {
  test("renders nothing when no outfit is selected", () => {
    const { container } = render(<OutfitDetail outfitId={null} onClose={vi.fn()} />);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  test("mark-as-worn calls the mutation", async () => {
    render(<OutfitDetail outfitId="o1" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /worn/i }));
    expect(markWorn).toHaveBeenCalledWith("o1");
  });

  test("edit navigates to the builder in edit mode", async () => {
    render(<OutfitDetail outfitId="o1" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /edit/i }));
    expect(push).toHaveBeenCalledWith("/outfits/builder?edit=o1");
  });

  test("duplicate and archive call their mutations", async () => {
    render(<OutfitDetail outfitId="o1" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /duplicate/i }));
    await userEvent.click(screen.getByRole("button", { name: /archive/i }));
    expect(duplicate).toHaveBeenCalledWith("o1");
    expect(del).toHaveBeenCalledWith("o1");
  });
});
