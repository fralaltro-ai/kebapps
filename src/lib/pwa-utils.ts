/**
 * pwa-utils.ts
 *
 * Single source of truth for PWA environment detection (standalone/TWA,
 * in-app browsers, platform), onboarding state, and explicit on-demand
 * install dialog triggers (zero session counters or unsolicited snooze keys).
 */

export const PWA_KEYS = {
  ONBOARDING_SEEN: "kebapp_onboarding_seen",
} as const;

/** Legacy keys removed from active writes, retained solely for clean full-reset purging. */
export const LEGACY_PWA_LOCAL_KEYS = [
  "kebapp_sessions",
  "kebapp_pwa_dismissed_until",
] as const;

export const LEGACY_PWA_SESSION_KEYS = ["kebapp_session_counted"] as const;

export const PWA_OPEN_INSTALL_EVENT = "kebapp:open-install-prompt";

export type InAppApp =
  | "instagram"
  | "facebook"
  | "tiktok"
  | "telegram"
  | "twitter"
  | "linkedin"
  | "snapchat";

export type PwaPlatform =
  | "ios-safari"
  | "ios-other"
  | "android-chrome"
  | "android-other"
  | "desktop";

export interface PlatformInfo {
  platform: PwaPlatform;
  inApp: InAppApp | null;
  /** True only when the native `beforeinstallprompt` flow is realistically usable. */
  canUseNativePrompt: boolean;
}

/* -------------------------------------------------------------------------- */
/* Pure parsing helpers (unit-testable without a DOM)                          */
/* -------------------------------------------------------------------------- */

/** Detects known in-app WebView browsers (Instagram, TikTok, Telegram, ...) from a User-Agent string. */
export function parseInAppBrowser(ua: string): InAppApp | null {
  if (!ua) return null;
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/TikTok|BytedanceWebview|musical_ly/i.test(ua)) return "tiktok";
  if (/Telegram|TelegramBot/i.test(ua)) return "telegram";
  if (/Twitter/i.test(ua)) return "twitter";
  if (/LinkedInApp/i.test(ua)) return "linkedin";
  if (/Snapchat/i.test(ua)) return "snapchat";
  return null;
}

/** Classifies OS/browser into the platform buckets the install dialog cares about. */
export function parsePlatform(
  ua: string,
  nav: { platform?: string; maxTouchPoints?: number }
): PwaPlatform {
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1);

  if (isIos) {
    const isNonSafariIos = /CriOS|FxiOS|EdgiOS|OPiOS|GSA/i.test(ua);
    const inApp = parseInAppBrowser(ua);
    return isNonSafariIos || inApp ? "ios-other" : "ios-safari";
  }

  const isAndroid = /Android/i.test(ua);
  if (isAndroid) {
    const isChrome =
      /Chrome/i.test(ua) && !/SamsungBrowser|Edg|OPR|Firefox|YaBrowser/i.test(ua);
    return isChrome ? "android-chrome" : "android-other";
  }

  return "desktop";
}

export interface StandaloneSignals {
  displayModeStandalone: boolean;
  navStandalone?: boolean;
  referrer: string;
  search: string;
}

/** True when running installed: PWA standalone display-mode, iOS legacy standalone, or launched as a TWA from Play Store. */
export function isStandaloneFrom(input: StandaloneSignals): boolean {
  if (input.displayModeStandalone) return true;
  if (input.navStandalone === true) return true;
  if (input.referrer.startsWith("android-app://")) return true;
  if (/(?:^|[?&])(?:mode=twa|utm_source=playstore)(?:&|$)/.test(input.search)) return true;
  return false;
}

/* -------------------------------------------------------------------------- */
/* DOM-reading wrappers                                                        */
/* -------------------------------------------------------------------------- */

function safeGetItem(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    // Safari private mode / storage disabled — degrade silently.
  }
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const navStandalone = (window.navigator as Navigator & { standalone?: boolean })
    .standalone;
  return isStandaloneFrom({
    displayModeStandalone: window.matchMedia?.("(display-mode: standalone)").matches === true,
    navStandalone,
    referrer: document.referrer || "",
    search: window.location.search || "",
  });
}

export function getPlatformInfo(): PlatformInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { platform: "desktop", inApp: null, canUseNativePrompt: false };
  }
  const ua = navigator.userAgent;
  const platform = parsePlatform(ua, {
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
  });
  const inApp = parseInAppBrowser(ua);
  return {
    platform,
    inApp,
    canUseNativePrompt: platform === "android-chrome" && inApp === null,
  };
}

export function openPwaInstallPrompt(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PWA_OPEN_INSTALL_EVENT));
}

export function hasSeenOnboarding(): boolean {
  if (typeof window === "undefined") return false;
  return safeGetItem(window.localStorage, PWA_KEYS.ONBOARDING_SEEN) === "true";
}

export function markOnboardingSeen(): void {
  if (typeof window === "undefined") return;
  safeSetItem(window.localStorage, PWA_KEYS.ONBOARDING_SEEN, "true");
}

/* -------------------------------------------------------------------------- */
/* beforeinstallprompt bridge                                                  */
/* -------------------------------------------------------------------------- */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => void;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __kebappDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

/** Reads the `beforeinstallprompt` event captured by the inline bootstrap script in layout.tsx. */
export function getDeferredPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === "undefined") return null;
  return window.__kebappDeferredPrompt ?? null;
}

export function clearDeferredPrompt(): void {
  if (typeof window === "undefined") return;
  window.__kebappDeferredPrompt = null;
}
