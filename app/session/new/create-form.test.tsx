import { describe, expect, it, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { CreateForm } from "./create-form";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));
const createSessionMock = vi.fn();
vi.mock("@/lib/sessions-api", () => ({ createSession: (...a: unknown[]) => createSessionMock(...a) }));

const ITEMS = [
  { id: "i1", name: "White shirt", cutoutPublicId: "c1", originalPublicId: "o1", dominantHex: "#fff", categoryId: "cat" },
  { id: "i2", name: "Black jeans", cutoutPublicId: "c2", originalPublicId: "o2", dominantHex: "#000", categoryId: "cat" },
];

describe("CreateForm", () => {
  it("creates a session with the chosen title and selected items", async () => {
    createSessionMock.mockResolvedValue({ ok: true, data: { code: "ABC123XYZ", id: "s1" } });
    const { getByLabelText, getByText, getByRole } = render(<CreateForm items={ITEMS as never} />);

    fireEvent.change(getByLabelText("Session title"), { target: { value: "Friday fit" } });
    fireEvent.click(getByText("White shirt"));
    fireEvent.click(getByRole("button", { name: /create session/i }));

    await waitFor(() =>
      expect(createSessionMock).toHaveBeenCalledWith({ title: "Friday fit", itemIds: ["i1"] }),
    );
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/session/ABC123XYZ"));
  });

  it("disables submit with no items selected", () => {
    const { getByRole } = render(<CreateForm items={ITEMS as never} />);
    expect(getByRole("button", { name: /create session/i })).toBeDisabled();
  });
});
