import { afterEach, describe, expect, test } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { OfflineBanner } from "./offline-banner";

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", { configurable: true, value });
}

afterEach(() => {
  setOnline(true);
});

describe("OfflineBanner", () => {
  test("renders nothing while online", () => {
    setOnline(true);
    render(<OfflineBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("appears when the browser goes offline and clears when it returns", async () => {
    setOnline(true);
    render(<OfflineBanner />);

    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      /viewing offline wardrobe\.?\s*changes will sync when connected\.?/i,
    );

    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event("online"));
    });
    // AnimatePresence plays the exit animation before unmounting — wait for
    // the real removal instead of asserting mid-flight.
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
  });
});
