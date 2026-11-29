"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { isStandalone, openPwaInstallPrompt } from "@/lib/pwa-utils";

interface PwaInstallButtonProps {
  variant?: "topbar" | "card";
}

/**
 * Explicit on-demand PWA install trigger (topbar icon button or card action in Profile Info).
 * Never writes session counters or snooze keys to browser storage.
 */
export function PwaInstallButton({ variant = "topbar" }: PwaInstallButtonProps) {
  const [canShow, setCanShow] = useState(false);

  useEffect(() => {
    setCanShow(!isStandalone());
    const handleInstalled = () => setCanShow(false);
    window.addEventListener("kebapp:installed", handleInstalled);
    return () => window.removeEventListener("kebapp:installed", handleInstalled);
  }, []);

  if (!canShow) return null;

  const handleClick = () => {
    triggerHaptic("light");
    openPwaInstallPrompt();
  };

  if (variant === "card") {
    return (
      <button
        type="button"
        onClick={handleClick}
        data-testid="profile-install-pwa-btn"
        className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-black uppercase tracking-wider flat-press inline-flex items-center justify-center gap-1.5"
      >
        <Download className="size-3.5 text-primary shrink-0" />
        <span>Installa app sul dispositivo</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      data-testid="topbar-install-pwa-btn"
      aria-label="Installa applicazione"
      title="Installa app"
      className="border size-11 sm:size-9 rounded-xl transition-all flex items-center justify-center flat-press shadow-sm bg-card hover:bg-primary/10 text-foreground hover:text-primary border-border hover:border-primary/50"
    >
      <Download className="size-4 text-primary" />
    </button>
  );
}
