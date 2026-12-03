import React from "react";
import { render, screen, cleanup, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import SplashScreen from "../components/SplashScreen";
import * as pwaUtils from "@/lib/pwa-utils";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: any) => <img {...props} />,
}));

describe("SplashScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("does not render blocking overlay in standard browser mode", () => {
    vi.spyOn(pwaUtils, "isStandalone").mockReturnValue(false);
    const { container } = render(<SplashScreen />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByAltText("KebApps Logo")).not.toBeInTheDocument();
  });

  it("renders splash briefly and unmounts when running in standalone PWA mode", () => {
    vi.spyOn(pwaUtils, "isStandalone").mockReturnValue(true);
    const { container } = render(<SplashScreen />);
    expect(screen.getByAltText("KebApps Logo")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.firstChild).toBeNull();
  });
});
