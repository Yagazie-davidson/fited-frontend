import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { SessionView } from "./session-view";
import type { SessionSnapshot } from "@/lib/session-types";

vi.mock("@/lib/session-events", () => ({ connectSessionEvents: () => () => {} }));
vi.mock("./lobby", () => ({ Lobby: () => <div>LOBBY_SCREEN</div> }));
vi.mock("./builder", () => ({ Builder: () => <div>BUILDER_SCREEN</div> }));
vi.mock("./completion", () => ({ Completion: () => <div>COMPLETION_SCREEN</div> }));

function snap(status: SessionSnapshot["status"]): SessionSnapshot {
  return {
    id: "s1", code: "ABC123XYZ", title: "t", status, hostId: "host", turnCursor: 0,
    activeParticipantId: null, outfitId: null, participants: [], pool: [], contributions: [],
  };
}

describe("SessionView", () => {
  it("renders the lobby when LOBBY", () => {
    const { getByText } = render(<SessionView initialSnapshot={snap("LOBBY")} myUserId="host" />);
    expect(getByText("LOBBY_SCREEN")).toBeTruthy();
  });
  it("renders the builder when ACTIVE", () => {
    const { getByText } = render(<SessionView initialSnapshot={snap("ACTIVE")} myUserId="host" />);
    expect(getByText("BUILDER_SCREEN")).toBeTruthy();
  });
  it("renders completion when COMPLETED", () => {
    const { getByText } = render(<SessionView initialSnapshot={snap("COMPLETED")} myUserId="host" />);
    expect(getByText("COMPLETION_SCREEN")).toBeTruthy();
  });
});
