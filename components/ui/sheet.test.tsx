import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
