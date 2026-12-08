import React from "react";
import { render, screen, cleanup, fireEvent, act, renderHook } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { ToastProvider } from "@/context/ToastContext";
import { resetLocalDbAdapterForTests, upsertMapCacheEntries, getMapCacheEntries, upsertDiaryEntry } from "@/lib/local-storage/db";
import { clearMemoryShopCache } from "@/hooks/useShopCache";
import { clearMapSession, useMapSession } from "@/hooks/useMapSession";
import { GPS_CONSENT_KEY, useGpsConsent } from "@/hooks/useGpsConsent";
import { MAPS_CONSENT_KEY, useMapConsent } from "@/hooks/useMapConsent";
import { serializeConsentChoice } from "@/lib/consent-storage";
import { useGeolocation } from "@/hooks/useGeolocation";
import MapConsentGate from "@/components/MapConsentGate";
import { GeoPermissionPrompt } from "@/components/map/GeoPermissionPrompt";
import KebabAdvancedMarker from "@/components/KebabAdvancedMarker";
import KebabMap from "@/components/KebabMap";
import MapPageClient from "@/app/map/MapPageClient";

const mockMapListeners = new Map<string, Array<() => void>>();
const mockMapSetCenter = vi.fn();
const mockMapPanTo = vi.fn();
const mockMapSetZoom = vi.fn();
const mockMapMoveCamera = vi.fn();
let mockCurrentCenter = { lat: 45.4642, lng: 9.19 };
let mockCurrentZoom = 14;
let mockOnIdleProp: (() => void) | undefined;

const mockMapInstance = {
  getCenter: () => ({ lat: () => mockCurrentCenter.lat, lng: () => mockCurrentCenter.lng }),
  getZoom: () => mockCurrentZoom,
  getHeading: () => 0,
  getBounds: () => ({
    getNorthEast: () => ({
      lat: () => mockCurrentCenter.lat + 0.01,
      lng: () => mockCurrentCenter.lng + 0.01,
    }),
    getSouthWest: () => ({
      lat: () => mockCurrentCenter.lat - 0.01,
      lng: () => mockCurrentCenter.lng - 0.01,
    }),
  }),
  setCenter: (pos: { lat: number; lng: number }) => {
    mockMapSetCenter(pos);
    mockCurrentCenter = { ...pos };
  },
  panTo: (pos: { lat: number; lng: number }) => {
    mockMapPanTo(pos);
    mockCurrentCenter = { ...pos };
  },
  setZoom: (z: number) => {
    mockMapSetZoom(z);
    mockCurrentZoom = z;
  },
  moveCamera: (cam: { center?: { lat: number; lng: number }; zoom?: number }) => {
    mockMapMoveCamera(cam);
    if (cam.center) mockCurrentCenter = { ...cam.center };
    if (cam.zoom !== undefined) mockCurrentZoom = cam.zoom;
  },
  addListener: (ev: string, fn: () => void) => {
    const arr = mockMapListeners.get(ev) || [];
    arr.push(fn);
    mockMapListeners.set(ev, arr);
    return { remove: () => {} };
  },
};

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

vi.mock("@react-google-maps/api", () => ({
  useJsApiLoader: () => ({ isLoaded: true, loadError: undefined }),
  GoogleMap: ({
    children,
    onLoad,
    onIdle,
  }: {
    children?: React.ReactNode;
    onLoad?: (map: unknown) => void;
    onIdle?: () => void;
  }) => {
    mockOnIdleProp = onIdle;
    React.useEffect(() => {
      onLoad?.(mockMapInstance);
    }, [onLoad]);
    return <div data-testid="mock-google-map">{children}</div>;
  },
  useGoogleMap: () => mockMapInstance,
}));

describe("Map anti-loop, marker hydration, scrollable consent popups & revocation", () => {
  const prevApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const prevTurnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const prevDisablePaid = process.env.NEXT_PUBLIC_DISABLE_PAID_APIS;
  const originalGeolocation = navigator.geolocation;

  beforeEach(async () => {
    vi.useFakeTimers();
    await resetLocalDbAdapterForTests();
    clearMemoryShopCache();
    clearMapSession();
    localStorage.clear();
    sessionStorage.clear();
    mockMapListeners.clear();
    mockMapSetCenter.mockClear();
    mockMapPanTo.mockClear();
    mockMapSetZoom.mockClear();
    mockMapMoveCamera.mockClear();
    mockCurrentCenter = { lat: 45.4642, lng: 9.19 };
    mockCurrentZoom = 14;
    mockOnIdleProp = undefined;
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = "AIzaSyLiveTestKeyForLoopSpec";
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.NEXT_PUBLIC_DISABLE_PAID_APIS;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    if (prevApiKey === undefined) {
      delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    } else {
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = prevApiKey;
    }
    if (prevTurnstileKey === undefined) {
      delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    } else {
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = prevTurnstileKey;
    }
    if (prevDisablePaid === undefined) {
      delete process.env.NEXT_PUBLIC_DISABLE_PAID_APIS;
    } else {
      process.env.NEXT_PUBLIC_DISABLE_PAID_APIS = prevDisablePaid;
    }
    Object.defineProperty(navigator, "geolocation", {
      value: originalGeolocation,
      configurable: true,
    });
    delete (window as unknown as { google?: unknown }).google;
  });

  it("does NOT loop /api/shops when watchPosition fires repeatedly before user pan", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));
    sessionStorage.setItem("kebapp_last_user_pos", JSON.stringify({ lat: 45.4642, lng: 9.19 }));

    let watchSuccessCb: ((pos: GeolocationPosition) => void) | null = null;
    const mockGeo = {
      getCurrentPosition: vi.fn((success: (pos: GeolocationPosition) => void) => {
        success({
          coords: { latitude: 45.4642, longitude: 9.19 },
        } as GeolocationPosition);
      }),
      watchPosition: vi.fn((success: (pos: GeolocationPosition) => void) => {
        watchSuccessCb = success;
        return 1;
      }),
      clearWatch: vi.fn(),
    };
    Object.defineProperty(navigator, "geolocation", {
      value: mockGeo,
      configurable: true,
    });

    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
        marker: {
          AdvancedMarkerElement: class {
            addEventListener() {}
            removeEventListener() {}
            set map(_v: unknown) {}
          },
        },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shops: [
          { place_id: "p1", name: null, latitude: 45.465, longitude: 9.191, data_source: "google" },
        ],
        source: "google",
        saturated: false,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    if (fetchMock.mock.calls.length === 0) {
      await act(async () => {
        mockOnIdleProp?.();
        vi.advanceTimersByTime(500);
        await Promise.resolve();
      });
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const shopsCallsBefore = fetchMock.mock.calls.filter((c) =>
      String(c[0]).startsWith("/api/shops")
    );
    expect(shopsCallsBefore).toHaveLength(1);

    // Simulate 5 noisy GPS watchPosition ticks + subsequent onIdle events
    for (let i = 1; i <= 5; i++) {
      await act(async () => {
        watchSuccessCb?.({
          coords: { latitude: 45.4642 + i * 0.0001, longitude: 9.19 + i * 0.0001 },
        } as GeolocationPosition);
        mockOnIdleProp?.();
        vi.advanceTimersByTime(1000);
        await Promise.resolve();
      });
    }

    const shopsCallsAfter = fetchMock.mock.calls.filter((c) =>
      String(c[0]).startsWith("/api/shops")
    );
    expect(shopsCallsAfter).toHaveLength(1);
  });

  it("does NOT refetch /api/shops on medium pan within expanded quantized region, and fetches when panning outside it", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
        marker: {
          AdvancedMarkerElement: class {
            addEventListener() {}
            removeEventListener() {}
            set map(_v: unknown) {}
          },
        },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shops: [
          { place_id: "p1", name: null, latitude: 45.465, longitude: 9.191, data_source: "google" },
        ],
        source: "google",
        saturated: false,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    if (fetchMock.mock.calls.length === 0) {
      await act(async () => {
        mockOnIdleProp?.();
        vi.advanceTimersByTime(500);
        await Promise.resolve();
      });
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Medium pan (+0.025 deg) stays inside the widened cached bounds -> no refetch
    mockCurrentCenter = { lat: 45.4642 + 0.025, lng: 9.19 + 0.025 };
    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    const shopsCallsMedium = fetchMock.mock.calls.filter((c) =>
      String(c[0]).startsWith("/api/shops")
    );
    expect(shopsCallsMedium).toHaveLength(1);

    // Large pan outside expanded bounds (+0.08 deg) fetches new region
    mockCurrentCenter = { lat: 45.4642 + 0.08, lng: 9.19 + 0.08 };
    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    const shopsCallsAfter = fetchMock.mock.calls.filter((c) =>
      String(c[0]).startsWith("/api/shops")
    );
    expect(shopsCallsAfter).toHaveLength(2);
  });

  it("does NOT retry in loop on HTTP 429 or empty valid google response", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    // Case 1: Empty valid response caches region and stops
    const emptyFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shops: [], source: "google", saturated: false }),
    });
    vi.stubGlobal("fetch", emptyFetch);

    const { unmount } = render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(emptyFetch).toHaveBeenCalledTimes(1);

    // Subsequent idle on same bounds hits cache without network call
    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(emptyFetch).toHaveBeenCalledTimes(1);
    unmount();

    // Case 2: HTTP 429 cools down immediately without retry storm
    clearMemoryShopCache();
    const rateLimitedFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: "Too Many Requests" }),
    });
    vi.stubGlobal("fetch", rateLimitedFetch);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(rateLimitedFetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(rateLimitedFetch).toHaveBeenCalledTimes(1);
  });

  it("hydrates KebabAdvancedMarker asynchronously via google.maps.importLibrary('marker')", async () => {
    const createdInstances: Array<{ position: unknown }> = [];
    class AsyncMarker {
      position: unknown;
      constructor(opts: { position: unknown }) {
        this.position = opts.position;
        createdInstances.push({ position: opts.position });
      }
      addEventListener() {}
      removeEventListener() {}
      set map(_v: unknown) {}
    }

    const importLibraryMock = vi.fn(async (lib: string) => {
      if (lib === "marker") {
        return { AdvancedMarkerElement: AsyncMarker };
      }
      return {};
    });

    (window as unknown as { google: unknown }).google = {
      maps: {
        importLibrary: importLibraryMock,
      },
    };

    render(
      <KebabAdvancedMarker position={{ lat: 45.46, lng: 9.19 }}>
        <span>Pin</span>
      </KebabAdvancedMarker>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(importLibraryMock).toHaveBeenCalledWith("marker");
    expect(createdInstances).toHaveLength(1);
    expect(createdInstances[0].position).toEqual({ lat: 45.46, lng: 9.19 });
  });

  it("renders MapConsentGate (pending & denied) and GeoPermissionPrompt with scrollable containers and portal accessibility", () => {
    // Pending state
    const { unmount: unmountPending } = render(
      <MapConsentGate>
        <div>Mappa Segreta</div>
      </MapConsentGate>
    );
    expect(screen.queryByText("Mappa Segreta")).not.toBeInTheDocument();
    const consentRegion = screen.getByRole("region", { name: "Consenso Google Maps" });
    expect(consentRegion.className).toContain("overflow-y-auto");
    expect(consentRegion.className).toContain("app-scroll");
    expect(consentRegion.firstElementChild?.className).toContain("my-auto");

    const acceptBtn = screen.getByRole("button", { name: "Attiva Google Maps" });
    const declineBtn = screen.getByRole("button", { name: "Continua senza mappa" });
    for (const btn of [acceptBtn, declineBtn]) {
      expect(btn.className).toContain("py-3.5");
      expect(btn.className).toContain("rounded-2xl");
      expect(btn.className).toContain("font-black");
      expect(btn.className).toContain("uppercase");
      expect(btn.className).toContain("text-sm");
    }
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacy-policy"
    );
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute(
      "href",
      "/cookie-policy"
    );
    expect(screen.getByRole("link", { name: "Termini di Servizio" })).toHaveAttribute(
      "href",
      "/terms"
    );
    expect(screen.getByRole("link", { name: /Norme sulla privacy di Google/i })).toHaveAttribute(
      "href",
      "https://policies.google.com/privacy"
    );
    unmountPending();

    // Denied state
    localStorage.setItem("kebapp_maps_consent", serializeConsentChoice("denied"));
    const { unmount: unmountDenied } = render(
      <MapConsentGate>
        <div>Mappa Segreta</div>
      </MapConsentGate>
    );
    const deniedHeading = screen.getByText("Mappa Google Non Attiva");
    const deniedCard = deniedHeading.closest("div.my-auto");
    expect(deniedCard).not.toBeNull();
    expect(deniedCard?.parentElement?.className).toContain("overflow-y-auto");
    expect(deniedCard?.parentElement?.className).toContain("app-scroll");
    unmountDenied();

    // GeoPermissionPrompt rendered in portal with scroll, no overflow-hidden on card, Escape dismiss
    const onAccept = vi.fn();
    const onDecline = vi.fn();
    render(
      <div className="pointer-events-none">
        <GeoPermissionPrompt onAccept={onAccept} onDecline={onDecline} />
      </div>
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.className).toContain("overflow-y-auto");
    expect(dialog.className).toContain("app-scroll");
    expect(dialog.className).toContain("pointer-events-auto");
    const innerCard = dialog.firstElementChild as HTMLElement;
    expect(innerCard.className).toContain("my-auto");
    expect(innerCard.className).not.toContain("overflow-hidden");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDecline).toHaveBeenCalledTimes(1);
  });

  it("revokes Maps and GPS consents completely: clears caches, mapSession, sessionStorage, watches, and in-flight fixes", async () => {
    await upsertMapCacheEntries([{ place_id: "cached_1", latitude: 45.46, longitude: 9.19 }]);
    expect(await getMapCacheEntries()).toHaveLength(1);

    localStorage.setItem(MAPS_CONSENT_KEY, serializeConsentChoice("granted"));
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));
    sessionStorage.setItem("kebapp_last_user_pos", JSON.stringify({ lat: 45.46, lng: 9.19 }));

    let pendingGeoCallback: ((pos: GeolocationPosition) => void) | null = null;
    const clearWatchMock = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn((cb: (pos: GeolocationPosition) => void) => {
          pendingGeoCallback = cb;
        }),
        watchPosition: vi.fn(() => 42),
        clearWatch: clearWatchMock,
      },
      configurable: true,
    });

    const sessionHook = renderHook(() => useMapSession());
    act(() => {
      sessionHook.result.current.save({ lat: 45.46, lng: 9.19 }, 15);
    });
    expect(sessionHook.result.current.get().center).toEqual({ lat: 45.46, lng: 9.19 });

    const mapsHook = renderHook(() => useMapConsent());
    const gpsHook = renderHook(() => useGpsConsent());
    const geoHook = renderHook(() => useGeolocation());

    expect(geoHook.result.current.position).toEqual({ lat: 45.46, lng: 9.19 });

    // Revoke Maps consent -> clears map_cache + mapSession
    await act(async () => {
      mapsHook.result.current.denyConsent();
      await Promise.resolve();
    });
    expect(mapsHook.result.current.status).toBe("denied");
    expect(await getMapCacheEntries()).toHaveLength(0);
    expect(sessionHook.result.current.get().center).toBeNull();

    // Save session again then revoke GPS consent -> clears sessionStorage, mapSession, watch, and geo position
    act(() => {
      sessionHook.result.current.save({ lat: 45.47, lng: 9.2 }, 15);
      gpsHook.result.current.denyGpsConsent();
    });

    expect(gpsHook.result.current.status).toBe("denied");
    expect(sessionStorage.getItem("kebapp_last_user_pos")).toBeNull();
    expect(sessionHook.result.current.get().center).toBeNull();
    expect(geoHook.result.current.position).toBeNull();
    expect(clearWatchMock).toHaveBeenCalledWith(42);

    // Late in-flight geolocation callback must NOT restore sessionStorage or position after revocation
    act(() => {
      pendingGeoCallback?.({
        coords: { latitude: 41.9, longitude: 12.5 },
      } as GeolocationPosition);
    });
    expect(sessionStorage.getItem("kebapp_last_user_pos")).toBeNull();
    expect(geoHook.result.current.position).toBeNull();

    // Cross-tab revocation via StorageEvent also clears sessionStorage & mapSession
    act(() => {
      localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));
      window.dispatchEvent(new StorageEvent("storage", { key: GPS_CONSENT_KEY }));
      sessionStorage.setItem("kebapp_last_user_pos", JSON.stringify({ lat: 44.5, lng: 11.3 }));
      sessionHook.result.current.save({ lat: 44.5, lng: 11.3 }, 14);
      localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
      window.dispatchEvent(new StorageEvent("storage", { key: GPS_CONSENT_KEY }));
    });
    expect(sessionStorage.getItem("kebapp_last_user_pos")).toBeNull();
    expect(sessionHook.result.current.get().center).toBeNull();
  });

  it("invalidates legacy string, mismatched policyVersion, and expired (>180 days) consents", () => {
    localStorage.setItem(MAPS_CONSENT_KEY, "granted");
    const legacyHook = renderHook(() => useMapConsent());
    expect(legacyHook.result.current.status).toBe("pending");
    expect(localStorage.getItem(MAPS_CONSENT_KEY)).toBeNull();
    legacyHook.unmount();

    localStorage.setItem(
      GPS_CONSENT_KEY,
      serializeConsentChoice("granted", Date.now(), "1.0")
    );
    const oldVersionHook = renderHook(() => useGpsConsent());
    expect(oldVersionHook.result.current.status).toBe("pending");
    expect(localStorage.getItem(GPS_CONSENT_KEY)).toBeNull();
    oldVersionHook.unmount();

    const expiredRecord = serializeConsentChoice("granted", Date.now() - 200 * 24 * 60 * 60 * 1000);
    localStorage.setItem(MAPS_CONSENT_KEY, expiredRecord);
    const expiredHook = renderHook(() => useMapConsent());
    expect(expiredHook.result.current.status).toBe("pending");
    expect(localStorage.getItem(MAPS_CONSENT_KEY)).toBeNull();
  });

  it("bypasses MapConsentGate in Zero-Cost mode without storing kebapp_maps_consent", () => {
    process.env.NEXT_PUBLIC_DISABLE_PAID_APIS = "1";
    render(
      <MapConsentGate>
        <div>Vista Zero-Cost Diretta</div>
      </MapConsentGate>
    );
    expect(screen.getByText("Vista Zero-Cost Diretta")).toBeInTheDocument();
    expect(localStorage.getItem(MAPS_CONSENT_KEY)).toBeNull();
  });

  it("keeps blocking loading screen visible until GPS fix and initial /api/shops complete", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));

    let watchCb: ((pos: GeolocationPosition) => void) | null = null;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: vi.fn((cb: (pos: GeolocationPosition) => void) => {
          watchCb = cb;
          return 1;
        }),
        clearWatch: vi.fn(),
      },
      configurable: true,
    });

    const markerPositions: Array<{ lat: number; lng: number }> = [];
    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
        marker: {
          AdvancedMarkerElement: class {
            constructor(opts: { position: { lat: number; lng: number }; content?: HTMLElement }) {
              markerPositions.push(opts.position);
              if (opts.content) document.body.appendChild(opts.content);
            }
            addEventListener() {}
            removeEventListener() {}
            set map(_v: unknown) {}
          },
        },
      },
    };

    let resolveFetch!: (value: unknown) => void;
    const pendingFetch = new Promise((res) => {
      resolveFetch = res;
    });
    const fetchMock = vi.fn().mockReturnValue(pendingFetch);
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Stage 1: awaiting GPS fix -> overlay visible & blocking, zero fetch yet
    const mapContainer = container.querySelector("[data-map-container]") as HTMLElement;
    expect(mapContainer).not.toBeNull();
    expect(mapContainer.className).toContain("pointer-events-none");
    expect(mapContainer).toHaveAttribute("aria-hidden", "true");
    const loadingStatus = screen.getByRole("status", { name: "Ricerca locali in corso..." });
    expect(loadingStatus).toHaveAttribute("aria-busy", "true");
    expect(loadingStatus.className).toContain("opacity-100");
    expect(screen.getByText("Rilevamento posizione GPS...")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Stage 2: GPS fix arrives, initial /api/shops is now in flight -> overlay STILL visible
    await act(async () => {
      watchCb?.({ coords: { latitude: 45.4642, longitude: 9.19 } } as GeolocationPosition);
      vi.advanceTimersByTime(300);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mapContainer.className).toContain("pointer-events-none");
    expect(mapContainer).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("status", { name: "Ricerca locali in corso..." })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Caricamento locali nella tua zona...")).toBeInTheDocument();

    // Stage 3: /api/shops resolves -> overlay fades out and pins are ready
    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({
          shops: [
            { place_id: "live_pin_2", name: null, latitude: 45.467, longitude: 9.193, data_source: "google" },
          ],
          source: "google",
          saturated: false,
        }),
      });
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(350);
      await Promise.resolve();
    });

    expect(mapContainer.className).not.toContain("pointer-events-none");
    expect(mapContainer).not.toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("status", { name: "Ricerca locali in corso..." })).not.toBeInTheDocument();
    expect(markerPositions.some((p) => p.lat === 45.467 && p.lng === 9.193)).toBe(true);
  });

  it("NEVER refetches /api/shops on zoom-in inside a saturated cached region and enforces MIN_MAP_ZOOM on zoom-out", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    const twentyShops = Array.from({ length: 20 }, (_, i) => ({
      place_id: `sat_${i}`,
      name: null,
      latitude: 45.464 + i * 0.0005,
      longitude: 9.19 + i * 0.0005,
      data_source: "google" as const,
    }));

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shops: twentyShops,
        source: "google",
        saturated: true,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Zoom in from 15 -> 16 -> 18 inside the loaded wide region: zero new fetches
    for (const z of [16, 18]) {
      mockCurrentZoom = z;
      await act(async () => {
        mockOnIdleProp?.();
        vi.advanceTimersByTime(800);
        await Promise.resolve();
      });
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Zoom out below MIN_MAP_ZOOM (12 < 13) snaps back to 13
    mockCurrentZoom = 12;
    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(100);
    });
    expect(mockMapSetZoom).toHaveBeenCalledWith(13);
  });

  it("locks browser page zoom on /map in MapPageClient while leaving .gm-style touch/wheel gestures intact", () => {
    const { unmount } = render(<MapPageClient />);
    expect(document.documentElement.classList.contains("route-locked")).toBe(true);

    const gestureEvt = new Event("gesturestart", { cancelable: true });
    document.dispatchEvent(gestureEvt);
    expect(gestureEvt.defaultPrevented).toBe(true);

    const outsideTouch = new Event("touchmove", { cancelable: true, bubbles: true });
    Object.defineProperty(outsideTouch, "touches", { value: [{}, {}] });
    document.body.dispatchEvent(outsideTouch);
    expect(outsideTouch.defaultPrevented).toBe(true);

    const gmContainer = document.createElement("div");
    gmContainer.className = "gm-style";
    document.body.appendChild(gmContainer);
    const gmTouch = new Event("touchmove", { cancelable: true, bubbles: true });
    Object.defineProperty(gmTouch, "touches", { value: [{}, {}] });
    gmContainer.dispatchEvent(gmTouch);
    expect(gmTouch.defaultPrevented).toBe(false);

    const outsideWheel = new WheelEvent("wheel", { cancelable: true, bubbles: true, ctrlKey: true });
    document.body.dispatchEvent(outsideWheel);
    expect(outsideWheel.defaultPrevented).toBe(true);

    const gmWheel = new WheelEvent("wheel", { cancelable: true, bubbles: true, ctrlKey: true });
    gmContainer.dispatchEvent(gmWheel);
    expect(gmWheel.defaultPrevented).toBe(false);

    gmContainer.remove();
    unmount();
    expect(document.documentElement.classList.contains("route-locked")).toBe(false);
  });

  it("loads /api/shops ONCE at GPS coordinates when initial GPS fix arrives via setCenter without onIdle firing", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));

    let watchCb: ((pos: GeolocationPosition) => void) | null = null;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: vi.fn((cb: (pos: GeolocationPosition) => void) => {
          watchCb = cb;
          return 1;
        }),
        clearWatch: vi.fn(),
      },
      configurable: true,
    });

    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shops: [{ place_id: "gps_shop_1", name: null, latitude: 45.07, longitude: 7.68, data_source: "google" }],
        source: "google",
        saturated: false,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // GPS fix arrives at Torino (45.0703, 7.6869) — far from initial default center, no onIdle emitted
    await act(async () => {
      watchCb?.({
        coords: { latitude: 45.0703, longitude: 7.6869 },
      } as GeolocationPosition);
      vi.advanceTimersByTime(300);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockMapSetCenter).toHaveBeenCalledWith({ lat: 45.0703, lng: 7.6869 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain("/api/shops");
    expect(calledUrl).toContain("northeastLat=45.1");
  });

  it("retries orderly when Turnstile cold-start returns empty token and surfaces recoverable retry banner if retries exhaust", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "real-turnstile-site-key";
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID = "TEST_PROD_MAP_ID";
    // NODE_ENV is "test" in vitest, so use production stub so missing Turnstile returns ""
    vi.stubEnv("NODE_ENV", "production");

    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shops: [], source: "google", saturated: false }),
    });
    vi.stubGlobal("fetch", fetchMock);

    // Phase 1: Turnstile fails initially, then becomes ready on retry
    let turnstileShouldFail = true;
    window.turnstile = {
      render: vi.fn((_el, opts: { action?: string; callback?: (t: string) => void; "error-callback"?: () => void }) => {
        if (opts.action === "shops_search") {
          (window as unknown as { __shopsTurnstileOpts?: typeof opts }).__shopsTurnstileOpts = opts;
          return "w-shops";
        }
        (window as unknown as { __geoTurnstileOpts?: typeof opts }).__geoTurnstileOpts = opts;
        return "w-geo";
      }) as unknown as NonNullable<Window["turnstile"]>["render"],
      execute: vi.fn((widgetId: string) => {
        const opts =
          widgetId === "w-shops"
            ? (window as unknown as {
                __shopsTurnstileOpts?: { callback?: (t: string) => void; "error-callback"?: () => void };
              }).__shopsTurnstileOpts
            : (window as unknown as {
                __geoTurnstileOpts?: { callback?: (t: string) => void; "error-callback"?: () => void };
              }).__geoTurnstileOpts;
        if (turnstileShouldFail) {
          opts?.["error-callback"]?.();
        } else {
          opts?.callback?.("fresh-shops-token");
        }
      }) as unknown as NonNullable<Window["turnstile"]>["execute"],
      reset: vi.fn() as unknown as NonNullable<Window["turnstile"]>["reset"],
      remove: vi.fn() as unknown as NonNullable<Window["turnstile"]>["remove"],
    };

    const { unmount } = render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Now Turnstile recovers before scheduled 1500ms retry
    turnstileShouldFail = false;
    await act(async () => {
      vi.advanceTimersByTime(1600);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    unmount();

    // Phase 2: Turnstile remains permanently failing -> exhausts retries and shows recoverable banner
    clearMemoryShopCache();
    fetchMock.mockClear();
    turnstileShouldFail = true;

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    // 1 initial attempt + 2 retries at 1500ms each
    for (let step = 0; step < 6; step++) {
      await act(async () => {
        vi.advanceTimersByTime(1600);
        await Promise.resolve();
        await Promise.resolve();
      });
    }

    const errBanner = screen.getByTestId("shops-fetch-error");
    expect(errBanner).toHaveTextContent(/Verifica anti-bot non pronta/i);

    turnstileShouldFail = false;
    await act(async () => {
      fireEvent.click(errBanner.querySelector("button")!);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("shops-fetch-error")).not.toBeInTheDocument();
  });

  it("validates MapSearchBar length (<2), handles geocode 403/429/500/google_error/timeout without false fallback to /api/shops", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shops: [], source: "google", saturated: false }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });

    const input = screen.getByLabelText("Cerca luogo o indirizzo");
    const form = input.closest("form")!;

    // 1. Short query (< 2 chars) fails client-side with zero API calls
    fetchMock.mockClear();
    fireEvent.change(input, { target: { value: "a" } });
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/almeno 2 caratteri/i);
    expect(fetchMock).not.toHaveBeenCalled();

    // 2. 403 on geocode-search triggers reset + single retry and succeeds
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 403 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          results: [{ place_id: "ChIJ_crema", lat: "45.36", lon: "9.68", display_name: null }],
          source: "google",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ shops: [], source: "google", saturated: false }),
      });

    fireEvent.change(input, { target: { value: "Crema" } });
    await act(async () => {
      fireEvent.submit(form);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockMapMoveCamera).toHaveBeenCalledWith({ center: { lat: 45.36, lng: 9.68 }, zoom: 15 });
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).startsWith("/api/geocode-search"))).toHaveLength(2);

    // Resolve pending focusArea fetch from Crema before testing Lodi
    await act(async () => {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
      await Promise.resolve();
    });

    // 3. Double 403 shows anti-bot error and NEVER falls back to /api/shops?q=
    fetchMock.mockClear();
    fetchMock.mockResolvedValue({ ok: false, status: 403 });
    fireEvent.change(input, { target: { value: "Lodi" } });
    await act(async () => {
      fireEvent.submit(form);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/Verifica anti-bot non riuscita/i);
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes("/api/shops?q="))).toBe(false);

    // 4. 429, 500, google_error, google_unavailable, invalid coordinates
    const cases: Array<{ label: string; mockResp: unknown; expectedRegex: RegExp }> = [
      {
        label: "429",
        mockResp: { ok: false, status: 429 },
        expectedRegex: /Troppe richieste di ricerca/i,
      },
      {
        label: "500",
        mockResp: { ok: false, status: 500 },
        expectedRegex: /Errore del server durante la ricerca/i,
      },
      {
        label: "google_error",
        mockResp: { ok: true, status: 200, json: async () => ({ results: [], source: "google_error" }) },
        expectedRegex: /temporaneamente non disponibile/i,
      },
      {
        label: "google_unavailable",
        mockResp: { ok: true, status: 200, json: async () => ({ results: [], source: "google_unavailable" }) },
        expectedRegex: /temporaneamente irraggiungibile/i,
      },
      {
        label: "NaN coords",
        mockResp: {
          ok: true,
          status: 200,
          json: async () => ({ results: [{ place_id: "bad", lat: "NaN", lon: "9.1", display_name: null }], source: "google" }),
        },
        expectedRegex: /Coordinate del luogo non valide/i,
      },
    ];

    for (const tc of cases) {
      fetchMock.mockClear();
      fetchMock.mockResolvedValueOnce(tc.mockResp);
      fireEvent.change(input, { target: { value: "Pavia" } });
      await act(async () => {
        fireEvent.submit(form);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(tc.expectedRegex);
      expect(screen.queryByText("Nessun luogo trovato.")).not.toBeInTheDocument();
      expect(fetchMock.mock.calls.some((c) => String(c[0]).includes("/api/shops?q="))).toBe(false);
    }

    // 5. Timeout (AbortError triggered by 10s search timer)
    fetchMock.mockClear();
    fetchMock.mockImplementationOnce(
      (_url: string, init?: { signal?: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        })
    );
    fireEvent.change(input, { target: { value: "Bergamo" } });
    await act(async () => {
      fireEvent.submit(form);
      await Promise.resolve();
      vi.advanceTimersByTime(10_500);
      await Promise.resolve();
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/ha impiegato troppo tempo/i);

    errSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("resolves MapAreaLoadingModal in focusArea even when awaitingInitialFix is active, onIdle never fires, or moveCamera throws", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("granted"));
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: vi.fn(),
        watchPosition: vi.fn(() => 1),
        clearWatch: vi.fn(),
      },
      configurable: true,
    });

    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
      },
    };

    mockMapMoveCamera.mockImplementation(() => {
      throw new Error("moveCamera unsupported");
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ shops: [], source: "google", saturated: false }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(50);
      await Promise.resolve();
    });

    fetchMock.mockClear();
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          results: [{ place_id: "ChIJ_asti", lat: "44.90", lon: "8.20", display_name: null }],
          source: "google",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          shops: [{ place_id: "asti_1", name: null, latitude: 44.901, longitude: 8.201, data_source: "google" }],
          source: "google",
          saturated: false,
        }),
      });

    const input = screen.getByLabelText("Cerca luogo o indirizzo");
    fireEvent.change(input, { target: { value: "Asti" } });

    await act(async () => {
      fireEvent.submit(input.closest("form")!);
      await Promise.resolve();
      await Promise.resolve();
    });

    // Fallback to setCenter/setZoom when moveCamera throws
    expect(mockMapSetCenter).toHaveBeenCalledWith({ lat: 44.9, lng: 8.2 });
    expect(mockMapSetZoom).toHaveBeenCalledWith(15);
    expect(screen.getByText("Caricamento locali...")).toBeInTheDocument();

    // Advance past 400ms areaIdleFallbackRef WITHOUT firing mockOnIdleProp
    await act(async () => {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByText("Caricamento locali...")).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some((c) => String(c[0]).startsWith("/api/shops?"))).toBe(true);
  });

  it("preserves Diary label when /api/shops returns null name and keeps fixed pin size across zoom changes", async () => {
    localStorage.setItem(GPS_CONSENT_KEY, serializeConsentChoice("denied"));
    await upsertDiaryEntry({
      place_id: "ChIJ_diary_kebab_1",
      shop_label: "Sultan Kebab",
      city: "Milano",
      country: "Italia",
      latitude: 45.465,
      longitude: 9.191,
      coords_expires_at: null,
      score_meat: 5,
      score_bread: 4,
      score_sauces: 5,
      score_value: 4,
      score_location: 4,
      note: "Ottimo",
    });

    const markerContainers: HTMLElement[] = [];
    const markerClickListeners = new Map<unknown, () => void>();
    (window as unknown as { google: unknown }).google = {
      maps: {
        Map: function MockMap() {},
        event: { trigger: vi.fn(), addListenerOnce: vi.fn() },
        marker: {
          AdvancedMarkerElement: class {
            constructor(opts: { content?: HTMLElement }) {
              if (opts?.content) {
                markerContainers.push(opts.content);
                document.body.appendChild(opts.content);
              }
            }
            addEventListener(ev: string, fn: () => void) {
              if (ev === "gmp-click") markerClickListeners.set(this, fn);
            }
            removeEventListener() {}
            set map(_v: unknown) {}
          },
        },
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        shops: [
          {
            place_id: "ChIJ_diary_kebab_1",
            name: null,
            latitude: 45.465,
            longitude: 9.191,
            data_source: "google",
          },
        ],
        source: "google",
        saturated: false,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ToastProvider>
        <KebabMap />
      </ToastProvider>
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });

    const pinEl = screen.getByRole("button", { name: "Locale visitato nel diario: Sultan Kebab" });
    expect(pinEl).toHaveAttribute("data-pin-status", "visited");
    expect(pinEl).not.toHaveAttribute("data-pin-density");
    expect(pinEl).toHaveAttribute("data-pin-size", "52");

    // Zoom in from 14 to 16 -> pin size remains fixed (no real-time zoom resizing)
    mockCurrentZoom = 16;
    await act(async () => {
      mockOnIdleProp?.();
      vi.advanceTimersByTime(700);
      await Promise.resolve();
    });

    expect(pinEl).not.toHaveAttribute("data-pin-density");
    expect(pinEl).toHaveAttribute("data-pin-size", "52");

    // Clicking the marker opens ShopInfoCard with preserved Diary label AND Google attribution
    await act(async () => {
      const firstClickHandler = Array.from(markerClickListeners.values())[0];
      firstClickHandler?.();
      await Promise.resolve();
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Sultan Kebab");
    expect(dialog.querySelector('img[src*="google_on_"]')).not.toBeNull();
  });
});
