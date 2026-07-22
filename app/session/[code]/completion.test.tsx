import { describe, expect, it, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { Completion } from "./completion";
import type { SessionSnapshot } from "@/lib/session-types";

const saveMock = vi.fn();
vi.mock("@/lib/sessions-api", () => ({ saveSession: (...a: unknown[]) => saveMock(...a) }));
vi.mock("./session-canvas", () => ({ SessionCanvas: () => <div data-testid="canvas" /> }));

function snap(over: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    id: "s1", code: "ABC123XYZ", title: "Friday fit", status: "COMPLETED", hostId: "host",
    turnCursor: 2, activeParticipantId: null, outfitId: null,
    participants: [], pool: [], contributions: [], ...over,
  };
}

describe("Completion", () => {
  it("host can save and sees a link after saving", async () => {
    saveMock.mockResolvedValue({ ok: true, data: { snapshot: snap({ outfitId: "o1" }), outfitId: "o1" } });
    const { getByRole, findByRole } = render(<Completion snapshot={snap()} myUserId="host" />);
    fireEvent.click(getByRole("button", { name: /save to my outfits/i }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledWith("ABC123XYZ", "Friday fit"));
    expect(await findByRole("link", { name: /view outfit/i })).toBeTruthy();
  });

  it("a non-host does not see the save control", () => {
    const { queryByRole } = render(<Completion snapshot={snap()} myUserId="jake" />);
    expect(queryByRole("button", { name: /save to my outfits/i })).toBeNull();
  });
});
