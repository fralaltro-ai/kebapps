import React from "react";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import PwaPrompt from "../components/ui/PwaPrompt";
import { PwaInstallButton } from "../components/ui/PwaInstallButton";
import { openPwaInstallPrompt } from "@/lib/pwa-utils";

const PIXEL_CHROME_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36";
const IPHONE_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

function mockMatchMedia(standaloneMatches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("display-mode: standalone") ? standaloneMatches : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function setUserAgent(ua: string) {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ua);
}

describe("PwaPrompt & PwaInstallButton (100% On-Demand, zero session counters)", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockMatchMedia(false);
    setUserAgent(PIXEL_CHROME_UA);
    window.__kebappDeferredPrompt = null;
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("never auto-opens via timer and writes zero session/snooze keys in storage", async () => {
    render(<PwaPrompt />);
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("opens on-demand when clicking PwaInstallButton and closes without writing storage", async () => {
    render(
      <>
        <PwaInstallButton variant="topbar" />
        <PwaPrompt />
      </>
    );

    const trigger = screen.getByTestId("topbar-install-pwa-btn");
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/tre puntini/i)).toBeInTheDocument();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    fireEvent.click(screen.getByRole("button", { name: /chiudi suggerimento installazione/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(localStorage.length).toBe(0);
  });

  it("supports Escape close, native beforeinstallprompt on Android Chrome, and iOS Safari instructions", async () => {
    const promptSpy = vi.fn();
    window.__kebappDeferredPrompt = {
      prompt: promptSpy,
      userChoice: Promise.resolve({ outcome: "accepted" }),
    } as unknown as NonNullable<Window["__kebappDeferredPrompt"]>;

    render(<PwaPrompt />);
    act(() => {
      openPwaInstallPrompt();
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Installa Ora/i }));
      await Promise.resolve();
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    setUserAgent(IPHONE_SAFARI_UA);
    act(() => {
      openPwaInstallPrompt();
    });
    expect(screen.getByText("Installa su iPhone")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("hides install button and refuses opening dialog when already running standalone", () => {
    mockMatchMedia(true);
    render(
      <>
        <PwaInstallButton variant="card" />
        <PwaPrompt />
      </>
    );

    expect(screen.queryByTestId("profile-install-pwa-btn")).not.toBeInTheDocument();
    act(() => {
      openPwaInstallPrompt();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
