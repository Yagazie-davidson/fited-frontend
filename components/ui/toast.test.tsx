import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toast } from "./toast";
import { expectNoAxeViolations } from "@/lib/test/axe";

afterEach(() => {
  vi.useRealTimers();
});

describe("Toast", () => {
  test("renders the message and, when given, the action label", () => {
    render(<Toast message="Item deleted" actionLabel="Undo" onAction={vi.fn()} onDismiss={vi.fn()} />);

    expect(screen.getByText("Item deleted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
  });

  test("is announced to assistive tech via a live region", () => {
    render(<Toast message="Item deleted" onDismiss={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Item deleted");
  });

  test("invokes the action and then dismisses when the action is pressed", async () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();
    const u = userEvent.setup();

    render(<Toast message="Item deleted" actionLabel="Undo" onAction={onAction} onDismiss={onDismiss} />);
    await u.click(screen.getByRole("button", { name: "Undo" }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test("auto-dismisses after the given duration (10s undo window)", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();

    render(<Toast message="Item deleted" durationMs={10_000} onDismiss={onDismiss} />);
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("accessibility", () => {
  test("has no axe violations", async () => {
    const { container } = render(
      <Toast message="Item deleted" actionLabel="Undo" onAction={vi.fn()} onDismiss={vi.fn()} />,
    );
    await expectNoAxeViolations(container);
  });
});
