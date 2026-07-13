import { describe, expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { OutfitPreview } from "./outfit-preview";
import type { OutfitItem } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function placed(id: string, over: Partial<OutfitItem> = {}): OutfitItem {
  return {
    id: `oi-${id}`,
    outfitId: "o1",
    itemId: id,
    x: 0.5,
    y: 0.5,
    scale: 1,
    rotation: 0,
    zIndex: 0,
    createdAt: "",
    item: {
      id,
      name: id,
      categoryId: "c",
      cutoutPublicId: `w/u/cut/${id}`,
      dominantHex: "#334455",
      status: "READY",
      deletedAt: null,
      ...(over.item ?? {}),
    },
    ...over,
  };
}

describe("OutfitPreview", () => {
  test("renders one positioned layer per item, at its normalized centre", () => {
    const { container } = render(<OutfitPreview items={[placed("a"), placed("b")]} />);
    const layers = container.querySelectorAll("[data-outfit-layer]");
    expect(layers.length).toBe(2);
    expect((layers[0] as HTMLElement).style.left).toBe("50%");
    expect((layers[0] as HTMLElement).style.top).toBe("50%");
  });

  test("shows a placeholder (no image) for a soft-deleted member item", () => {
    const missing = placed("gone", { item: { id: "gone", name: null, categoryId: "c", cutoutPublicId: null, dominantHex: null, status: "READY", deletedAt: "2026-07-13T00:00:00Z" } });
    const { container } = render(<OutfitPreview items={[missing]} />);
    expect(container.querySelectorAll("img").length).toBe(0);
    expect(container.querySelector("[data-outfit-missing]")).not.toBeNull();
  });
});
