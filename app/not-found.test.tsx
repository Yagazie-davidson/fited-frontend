import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

describe("NotFound", () => {
  test("renders the 404 register and a way back", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /not found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to wardrobe/i })).toHaveAttribute(
      "href",
      "/wardrobe",
    );
  });
});
