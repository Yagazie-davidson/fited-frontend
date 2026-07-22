import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AddItem } from "./add-item";
import type { Category } from "@/lib/wardrobe-types";

const categories: Category[] = [
  { id: "c-shirts", slug: "shirts", name: "Shirts", layerSlot: "TOP", sortOrder: 1, createdAt: "", updatedAt: "" },
];

beforeEach(() => {
  // jsdom doesn't implement object URLs.
  URL.createObjectURL = vi.fn(() => "blob:preview-1");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function selectFile(bytes: number, type = "image/jpeg", name = "shirt.jpg"): File {
  const file = new File([new Uint8Array([1])], name, { type });
  Object.defineProperty(file, "size", { value: bytes });
  return file;
}

describe("AddItem", () => {
  test("the file input has no capture hint, so mobile browsers offer their native chooser (camera + files) instead of jumping straight to the camera", async () => {
    render(<AddItem categories={categories} onCommit={vi.fn()} />);

    expect(screen.getByTestId("add-item-input")).not.toHaveAttribute("capture");
  });

  test("rejects a file over 10MB with a message and never opens the form or an object URL", async () => {
    const onCommit = vi.fn();
    const u = userEvent.setup();
    render(<AddItem categories={categories} onCommit={onCommit} />);

    await u.upload(screen.getByTestId("add-item-input"), selectFile(12 * 1024 * 1024));

    expect(screen.getByRole("alert")).toHaveTextContent(/10\s?MB/i);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  test("a valid file opens the form with a preview and commits category + name", async () => {
    const onCommit = vi.fn();
    const u = userEvent.setup();
    render(<AddItem categories={categories} onCommit={onCommit} />);

    await u.upload(screen.getByTestId("add-item-input"), selectFile(2 * 1024 * 1024));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByAltText(/preview/i)).toBeInTheDocument();

    await u.selectOptions(screen.getByLabelText("Category"), "c-shirts");
    await u.type(screen.getByLabelText(/Name/i), "Blue oxford");
    await u.click(screen.getByRole("button", { name: /add to wardrobe/i }));

    expect(onCommit).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "c-shirts", name: "Blue oxford", previewUrl: "blob:preview-1" }),
    );
  });

  test("the commit button stays disabled until a category is chosen", async () => {
    const u = userEvent.setup();
    render(<AddItem categories={categories} onCommit={vi.fn()} />);

    await u.upload(screen.getByTestId("add-item-input"), selectFile(1024));

    expect(screen.getByRole("button", { name: /add to wardrobe/i })).toBeDisabled();
    await u.selectOptions(screen.getByLabelText("Category"), "c-shirts");
    expect(screen.getByRole("button", { name: /add to wardrobe/i })).toBeEnabled();
  });

  test("compact renders an icon-only trigger with an accessible label, and still opens the form", async () => {
    const u = userEvent.setup();
    render(<AddItem categories={categories} onCommit={vi.fn()} compact />);

    const trigger = screen.getByRole("button", { name: "Add item" });
    expect(trigger).not.toHaveTextContent("Add item"); // icon-only — name comes from aria-label
    expect(screen.queryByText("Add item")).not.toBeInTheDocument();

    await u.upload(screen.getByTestId("add-item-input"), selectFile(1024));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
