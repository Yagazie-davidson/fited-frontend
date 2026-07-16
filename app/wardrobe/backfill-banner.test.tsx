import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BackfillBanner, BACKFILL_DISMISS_KEY, itemsNeedingCutouts } from "./backfill-banner";
import type { ClothingItem } from "@/lib/wardrobe-types";

const reprocessItem = vi.hoisted(() => vi.fn());
vi.mock("@/lib/wardrobe-api", () => ({ reprocessItem }));

function item(id: string, over: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id, userId: "u", categoryId: "c", name: id, brand: null, notes: null,
    seasons: [], occasions: [], formality: 3, pattern: "SOLID", isFavorite: false,
    wearCount: 0, lastWornAt: null, status: "READY", processingError: null,
    originalPublicId: `w/u/orig/${id}`, cutoutPublicId: null, dominantHex: null,
    deletedAt: null, createdAt: "", updatedAt: "",
    ...over,
  };
}

function wrap(ui: React.ReactNode) {
  const client = new QueryClient();
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_CUTOUTS_ENABLED", "true");
  reprocessItem.mockResolvedValue({ ok: true, data: item("x", { status: "PROCESSING" }) });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  window.sessionStorage.clear();
});

describe("itemsNeedingCutouts", () => {
  test("selects READY items with no cutout, skipping processing/deleted/cutout-bearing ones", () => {
    const needs = itemsNeedingCutouts([
      item("plain"),
      item("has-cutout", { cutoutPublicId: "w/u/cut/has-cutout" }),
      item("processing", { status: "PROCESSING" }),
      item("failed", { status: "FAILED" }),
      item("deleted", { deletedAt: "2026-07-16T00:00:00Z" }),
    ]);
    expect(needs.map((i) => i.id)).toEqual(["plain"]);
  });
});

describe("BackfillBanner", () => {
  test("renders nothing when NEXT_PUBLIC_CUTOUTS_ENABLED is not \"true\"", () => {
    vi.stubEnv("NEXT_PUBLIC_CUTOUTS_ENABLED", "false");
    wrap(<BackfillBanner items={[item("a")]} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  test("renders nothing when every item already has a cutout", () => {
    wrap(<BackfillBanner items={[item("a", { cutoutPublicId: "w/u/cut/a" })]} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  test("offers to add cutouts for the N items missing them", () => {
    wrap(<BackfillBanner items={[item("a"), item("b")]} />);
    expect(screen.getByText(/2 items don't have cutouts yet/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /add cutouts/i })).toBeEnabled();
  });

  test("Not now dismisses for the session (persisted in sessionStorage)", async () => {
    wrap(<BackfillBanner items={[item("a")]} />);
    await userEvent.click(screen.getByRole("button", { name: /not now/i }));
    expect(screen.queryByText(/don't have cutouts/i)).toBeNull();
    expect(window.sessionStorage.getItem(BACKFILL_DISMISS_KEY)).not.toBeNull();
  });

  test("a prior session dismissal keeps the banner hidden", () => {
    window.sessionStorage.setItem(BACKFILL_DISMISS_KEY, "1");
    wrap(<BackfillBanner items={[item("a")]} />);
    expect(screen.queryByText(/don't have cutouts/i)).toBeNull();
  });

  test("Add cutouts reprocesses each item sequentially", async () => {
    wrap(<BackfillBanner items={[item("a"), item("b"), item("c")]} />);
    await userEvent.click(screen.getByRole("button", { name: /add cutouts/i }));
    await waitFor(() => expect(reprocessItem).toHaveBeenCalledTimes(3));
    expect(reprocessItem.mock.calls.map((c) => c[0])).toEqual(["a", "b", "c"]);
  });

  test("partial failures finish the batch and surface one summary toast", async () => {
    reprocessItem
      .mockResolvedValueOnce({ ok: false, status: 409, message: "conflict" })
      .mockResolvedValueOnce({ ok: true, data: item("b", { status: "PROCESSING" }) })
      .mockResolvedValueOnce({ ok: false, status: 500, message: "boom" });
    wrap(<BackfillBanner items={[item("a"), item("b"), item("c")]} />);
    await userEvent.click(screen.getByRole("button", { name: /add cutouts/i }));
    await waitFor(() => expect(reprocessItem).toHaveBeenCalledTimes(3));
    expect(await screen.findByText(/couldn't reprocess 2 items/i)).toBeTruthy();
  });

  // Loop guard: a pass that "completes" but leaves items READY with null
  // cutouts (e.g. the API flag is actually off) must not re-nag this session.
  test("a completed pass with no resulting cutouts self-dismisses for the session", async () => {
    const items = [item("a")];
    const { rerender } = wrap(<BackfillBanner items={items} />);
    await userEvent.click(screen.getByRole("button", { name: /add cutouts/i }));
    await waitFor(() => expect(reprocessItem).toHaveBeenCalledTimes(1));
    // Polling settles: the item is READY again, cutout still null.
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <BackfillBanner items={[item("a")]} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.queryByText(/don't have cutouts/i)).toBeNull());
    expect(window.sessionStorage.getItem(BACKFILL_DISMISS_KEY)).not.toBeNull();
  });
});
