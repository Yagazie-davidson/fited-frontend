import { useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sheet } from "./sheet";

describe("Sheet", () => {
  test("does not render its content when closed", () => {
    render(
      <Sheet open={false} onClose={vi.fn()} title="Details">
        <p>Body content</p>
      </Sheet>,
    );
    expect(screen.queryByText("Body content")).not.toBeInTheDocument();
  });

  test("renders as a labelled modal dialog when open", () => {
    render(
      <Sheet open onClose={vi.fn()} title="Item details">
        <p>Body content</p>
      </Sheet>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName("Item details");
    expect(screen.getByText("Body content")).toBeInTheDocument();
  });

  test("closes when the close button is pressed", async () => {
    const onClose = vi.fn();
    const u = userEvent.setup();
    render(
      <Sheet open onClose={onClose} title="Details">
        <p>Body</p>
      </Sheet>,
    );
    await u.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("closes when the backdrop scrim is clicked", async () => {
    const onClose = vi.fn();
    const u = userEvent.setup();
    render(
      <Sheet open onClose={onClose} title="Details">
        <p>Body</p>
      </Sheet>,
    );
    await u.click(screen.getByTestId("sheet-scrim"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("closes on Escape", async () => {
    const onClose = vi.fn();
    const u = userEvent.setup();
    render(
      <Sheet open onClose={onClose} title="Details">
        <p>Body</p>
      </Sheet>,
    );
    await u.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// M6 a11y pass: focus must return to whatever opened the sheet when it
// closes, or keyboard users are dumped at the top of the document.
function OpenerHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open sheet
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Details">
        <p>Body content</p>
      </Sheet>
    </>
  );
}

describe("Sheet focus management", () => {
  test("focus moves into the dialog on open and returns to the opener on close", async () => {
    const u = userEvent.setup();
    render(<OpenerHarness />);

    const opener = screen.getByRole("button", { name: /open sheet/i });
    await u.click(opener);
    expect(screen.getByRole("dialog")).toHaveFocus();

    await u.keyboard("{Escape}");
    // AnimatePresence plays the exit animation before unmounting — wait for
    // the real removal instead of asserting mid-flight.
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
});

