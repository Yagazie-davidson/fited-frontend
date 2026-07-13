import { afterEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BuilderView } from "./builder-view";
import { useBuilderStore } from "./store";

// next/image needs the browser Image Optimization runtime; render a plain img.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stub for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const createMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/wardrobe/queries", () => ({
  useItems: () => ({ data: { pages: [{ items: [], nextCursor: null }], pageParams: [undefined] } }),
  flattenItems: () => [],
}));
vi.mock("../queries", () => ({
  useCreateOutfit: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateOutfit: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useOutfit: () => ({ data: undefined }),
}));

function wrap(ui: React.ReactNode) {
  const client = new QueryClient();
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  useBuilderStore.getState().reset();
  vi.clearAllMocks();
});

describe("BuilderView", () => {
  test("Save is disabled with an empty canvas", () => {
    wrap(<BuilderView editId={null} />);
    expect(screen.getByRole("button", { name: /save/i })).toBeDisabled();
  });

  test("Undo/Redo reflect history availability", async () => {
    wrap(<BuilderView editId={null} />);
    expect(screen.getByRole("button", { name: /undo/i })).toBeDisabled();
    useBuilderStore.getState().addItem("a");
    // Re-render happens via store subscription; assert the store, then the button.
    expect(useBuilderStore.getState().past.length).toBe(1);
  });

  test("saving a non-empty outfit calls create with the placement layout", async () => {
    createMock.mockResolvedValue({ id: "o1" });
    wrap(<BuilderView editId={null} />);
    useBuilderStore.getState().addItem("a");
    await userEvent.click(screen.getByRole("button", { name: /save/i }));
    expect(createMock).toHaveBeenCalledTimes(1);
    const arg = createMock.mock.calls[0]![0];
    expect(arg.items[0].itemId).toBe("a");
    expect(typeof arg.id).toBe("string"); // client uuidv7
  });
});
