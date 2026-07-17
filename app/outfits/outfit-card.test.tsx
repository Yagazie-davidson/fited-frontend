import { describe, expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { OutfitCard } from "./outfit-card";
import type { Outfit } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function outfit(over: Partial<Outfit> = {}): Outfit {
  return {
    id: "o1", userId: "u", name: "Friday", isFavorite: false, wearCount: 0,
    lastWornAt: null, deletedAt: null, createdAt: "", updatedAt: "", items: [],
    ...over,
  };
}

describe("OutfitCard", () => {
  // Owner direction 2026-07-17 (same as the wardrobe tiles): no card UI — the
  // outfit sits straight on the gallery-white app surface. No elevated
  // backing, no hairline border, and the meta row loses its top rule.
  test("the card has no card chrome", () => {
    const { container } = render(
      <OutfitCard outfit={outfit()} onOpen={vi.fn()} onToggleFavorite={vi.fn()} />,
    );

    const root = container.firstElementChild!;
    expect(root.className).not.toContain("bg-surface-elevated");
    expect(root.className).not.toContain("border");
    expect(container.querySelector(".border-t")).toBeNull();
  });
});
