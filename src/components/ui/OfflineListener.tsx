"use client";

import { useState, useEffect } from "react";
import { WifiOff, Wifi } from "lucide-react";

export default function OfflineListener() {
  const [isOffline, setIsOffline] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setShowReconnected(true);
      const timer = setTimeout(() => setShowReconnected(false), 3000);
      return () => clearTimeout(timer);
    };
    const handleOffline = () => {
      setIsOffline(true);
      setShowReconnected(false);
    };

    if (typeof window !== "undefined") {
      setIsOffline(!navigator.onLine);
      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  if (isOffline) {
    return (
      <div className="fixed top-[calc(3.75rem+var(--safe-t))] sm:top-[calc(4.5rem+var(--safe-t))] left-1/2 -translate-x-1/2 z-[10001] max-w-[calc(100vw-1.5rem)] animate-in slide-in-from-top-4 duration-300">
        <div className="bg-red-600 text-white px-4 py-2.5 rounded-2xl shadow-dropdown flex items-center gap-2.5 border border-red-500/60 whitespace-nowrap">
          <WifiOff className="size-4 shrink-0 animate-pulse" />
          <span className="font-black uppercase tracking-widest text-xs">Connessione Persa</span>
        </div>
      </div>
    );
  }

  if (showReconnected) {
    return (
      <div className="fixed top-[calc(3.75rem+var(--safe-t))] sm:top-[calc(4.5rem+var(--safe-t))] left-1/2 -translate-x-1/2 z-[10001] max-w-[calc(100vw-1.5rem)] animate-in fade-in zoom-in duration-300">
        <div className="bg-green-600 text-white px-4 py-2.5 rounded-2xl shadow-dropdown flex items-center gap-2.5 border border-green-500/60 whitespace-nowrap">
          <Wifi className="size-4 shrink-0" />
          <span className="font-black uppercase tracking-widest text-xs">Connessione Ripristinata</span>
        </div>
      </div>
    );
  }

  return null;
}
