import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { expectNoAxeViolations } from "@/lib/test/axe";

const { dismiss } = vi.hoisted(() => ({ dismiss: vi.fn() }));

vi.mock("@/lib/splash-gate", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/splash-gate")>()),
  useSplashGate: vi.fn().mockReturnValue({
    open: true,
    videoSrc: "/launch-splash-full.mp4",
    dismiss,
  }),
}));

import { useSplashGate } from "@/lib/splash-gate";
import { LaunchSplash } from "./launch-splash";

afterEach(() => {
  vi.mocked(useSplashGate).mockReturnValue({
    open: true,
    videoSrc: "/launch-splash-full.mp4",
    dismiss,
  });
});

describe("LaunchSplash", () => {
  test("renders nothing when the gate is closed", () => {
    vi.mocked(useSplashGate).mockReturnValue({
      open: false,
      videoSrc: "/launch-splash-full.mp4",
      dismiss,
    });
    const { container } = render(<LaunchSplash />);
    expect(container).toBeEmptyDOMElement();
  });

  test("renders the full clip on a first-ever cold start", () => {
    render(<LaunchSplash />);
    const video = screen.getByTestId("launch-splash").querySelector("video");
    expect(video).toHaveAttribute("src", "/launch-splash-full.mp4");
  });

  test("renders the short clip on a repeat cold start", () => {
    vi.mocked(useSplashGate).mockReturnValue({
      open: true,
      videoSrc: "/launch-splash-short.mp4",
      dismiss,
    });
    render(<LaunchSplash />);
    const video = screen.getByTestId("launch-splash").querySelector("video");
    expect(video).toHaveAttribute("src", "/launch-splash-short.mp4");
  });

  test("clicking anywhere on the overlay dismisses", () => {
    render(<LaunchSplash />);
    fireEvent.click(screen.getByTestId("launch-splash"));
    expect(dismiss).toHaveBeenCalled();
  });

  test("the video ending dismisses", () => {
    render(<LaunchSplash />);
    const video = screen.getByTestId("launch-splash").querySelector("video")!;
    fireEvent.ended(video);
    expect(dismiss).toHaveBeenCalled();
  });

  test("a video error dismisses instead of leaving a blocked overlay", () => {
    render(<LaunchSplash />);
    const video = screen.getByTestId("launch-splash").querySelector("video")!;
    fireEvent.error(video);
    expect(dismiss).toHaveBeenCalled();
  });

  // 15s timeout: axe-core's preloadMedia step waits on a `loadedmetadata`
  // event for `video[autoplay]` elements (axe-core doesn't treat React's
  // `muted` DOM *property* as the `muted` *attribute* that would exempt it).
  // jsdom never fires that event, so axe falls back to its own internal
  // 10000ms preload timeout before completing the scan — longer than
  // vitest's 5000ms default. Not a real a11y violation; confirmed by
  // rerunning with a longer timeout, which passes with zero violations.
  test(
    "no axe violations",
    async () => {
      const { container } = render(<LaunchSplash />);
      await expectNoAxeViolations(container);
    },
    15000,
  );
});
