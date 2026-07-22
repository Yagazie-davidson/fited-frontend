import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { OutfitPreview } from "./outfit-preview";
import { resetImageLoadCache } from "@/lib/image-load-cache";
import type { OutfitItem } from "@/lib/outfit-types";

// next/image needs the browser Image Optimization runtime; render a plain img
// (className/placeholder/onLoad forwarded — the cutout depth-shadow rule and
// the loaded-once blur skip are asserted on it).
vi.mock("next/image", () => ({
  default: ({
    alt,
    className,
    placeholder,
    onLoad,
  }: {
    alt: string;
    className?: string;
    placeholder?: string;
    onLoad?: () => void;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
    <img
      alt={alt}
      className={className}
      data-placeholder={placeholder ?? "empty"}
      onLoad={onLoad}
    />
  ),
}));

afterEach(() => {
  resetImageLoadCache();
});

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
      originalPublicId: `w/u/orig/${id}`,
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
    const missing = placed("gone", { item: { id: "gone", name: null, categoryId: "c", originalPublicId: "w/u/orig/gone", cutoutPublicId: null, dominantHex: null, status: "READY", deletedAt: "2026-07-13T00:00:00Z" } });
    const { container } = render(<OutfitPreview items={[missing]} />);
    expect(container.querySelectorAll("img").length).toBe(0);
    expect(container.querySelector("[data-outfit-missing]")).not.toBeNull();
  });

  // The flag-off pipeline (BG_REMOVAL_ENABLED=false) finalizes items READY with
  // no cutout; the preview must fall back to the original image exactly like
  // the builder canvas does, not render a missing placeholder.
  test("a READY item with no cutout falls back to the original image", () => {
    const noCutout = placed("a", {
      item: { id: "a", name: "a", categoryId: "c", originalPublicId: "w/u/orig/a", cutoutPublicId: null, dominantHex: null, status: "READY", deletedAt: null },
    });
    const { container } = render(<OutfitPreview items={[noCutout]} />);
    expect(container.querySelector("[data-outfit-missing]")).toBeNull();
    expect(container.querySelectorAll("img").length).toBe(1);
  });

  // §6: the depth drop-shadow follows a cutout's alpha contour; under an
  // opaque original-photo rectangle the same shadow reads wrong, so the
  // fallback renders without it.
  test("a cutout carries the depth shadow; the original-photo fallback doesn't", () => {
    const withCutout = render(<OutfitPreview items={[placed("a")]} />);
    expect(withCutout.container.querySelector("img")!.className).toContain("drop-shadow-cutout");

    const fallback = render(
      <OutfitPreview
        items={[
          placed("b", {
            item: { id: "b", name: "b", categoryId: "c", originalPublicId: "w/u/orig/b", cutoutPublicId: null, dominantHex: null, status: "READY", deletedAt: null },
          }),
        ]}
      />,
    );
    expect(fallback.container.querySelector("img")!.className).not.toContain("drop-shadow-cutout");
  });

  // Owner direction 2026-07-17 (same as the wardrobe tiles): no card backing —
  // the outfit renders straight onto whatever surface hosts it (gallery grid,
  // detail sheet), with no paper-white panel, float shadow, or rounded clip.
  test("the preview has no card backing", () => {
    const { container } = render(<OutfitPreview items={[placed("a")]} />);
    const surface = container.firstElementChild as HTMLElement;
    expect(surface.className).not.toContain("bg-surface-canvas");
    expect(surface.className).not.toContain("shadow-ambient");
    expect(surface.className).not.toContain("rounded");
  });

  // Items still PROCESSING (or FAILED) have no renderable image yet.
  test("a PROCESSING item without a cutout still shows the placeholder", () => {
    const processing = placed("b", {
      item: { id: "b", name: "b", categoryId: "c", originalPublicId: "w/u/orig/b", cutoutPublicId: null, dominantHex: null, status: "PROCESSING", deletedAt: null },
    });
    const { container } = render(<OutfitPreview items={[processing]} />);
    expect(container.querySelector("[data-outfit-missing]")).not.toBeNull();
  });

  // A page switch remounts the preview fresh; without this, a cached cutout
  // would still replay its blur cross-fade every single revisit.
  test("skips the blur placeholder on a remount after the image already loaded once", () => {
    const { container, unmount } = render(<OutfitPreview items={[placed("a")]} />);
    expect(container.querySelector("img")!.dataset.placeholder).toBe("blur");
    container.querySelector("img")!.dispatchEvent(new Event("load"));
    unmount();

    const { container: remounted } = render(<OutfitPreview items={[placed("a")]} />);
    expect(remounted.querySelector("img")!.dataset.placeholder).toBe("empty");
  });
});
