import React from "react";
import { render, screen, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import { DynamicShopPin } from "../DynamicShopPin";

describe("DynamicShopPin", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders zoom-adaptive compact and normal pixel sizes while keeping a 44x44 touch target", () => {
    const cases = [
      { status: "unvisited" as const, isSelected: false, density: "compact" as const, expectedSize: "30" },
      { status: "unvisited" as const, isSelected: false, density: "normal" as const, expectedSize: "36" },
      { status: "wishlist" as const, isSelected: false, density: "compact" as const, expectedSize: "34" },
      { status: "wishlist" as const, isSelected: false, density: "normal" as const, expectedSize: "40" },
      { status: "visited" as const, isSelected: false, density: "compact" as const, expectedSize: "36" },
      { status: "visited" as const, isSelected: false, density: "normal" as const, expectedSize: "42" },
      { status: "unvisited" as const, isSelected: true, density: "compact" as const, expectedSize: "42" },
      { status: "visited" as const, isSelected: true, density: "normal" as const, expectedSize: "46" },
    ];

    for (const tc of cases) {
      const { unmount } = render(
        <DynamicShopPin status={tc.status} isSelected={tc.isSelected} density={tc.density} />
      );
      const pinButton = screen.getByRole("button");
      expect(pinButton).toHaveAttribute("data-pin-density", tc.density);
      expect(pinButton).toHaveAttribute("data-pin-size", tc.expectedSize);
      expect(pinButton.className).toContain("w-11");
      expect(pinButton.className).toContain("h-11");
      expect(pinButton.className).toContain("items-end");
      unmount();
    }
  });

  it("enriches aria-label only when shopLabel is provided and never renders floating map text", () => {
    const { rerender } = render(
      <DynamicShopPin status="visited" personalRating={4.5} shopLabel="Sultan Kebab" />
    );

    const pinWithLabel = screen.getByRole("button");
    expect(pinWithLabel).toHaveAttribute("aria-label", "Locale visitato nel diario: Sultan Kebab");
    expect(screen.queryByText("Sultan Kebab")).not.toBeInTheDocument();

    rerender(<DynamicShopPin status="unvisited" shopLabel={null} />);
    const pinWithoutLabel = screen.getByRole("button");
    expect(pinWithoutLabel).toHaveAttribute("aria-label", "Locale non ancora visitato");
  });

  it("renders tight head-hugging status rings per pin state", () => {
    const { container, rerender } = render(<DynamicShopPin status="visited" personalRating={4} />);
    expect(container.querySelector(".ring-emerald-500")).not.toBeNull();

    rerender(<DynamicShopPin status="wishlist" />);
    expect(container.querySelector(".ring-amber-500")).not.toBeNull();

    rerender(<DynamicShopPin status="unvisited" isSelected />);
    expect(container.querySelector(".ring-primary")).not.toBeNull();

    rerender(<DynamicShopPin status="unvisited" isSelected={false} />);
    expect(container.querySelector("span[aria-hidden='true']")).toBeNull();
  });
});
