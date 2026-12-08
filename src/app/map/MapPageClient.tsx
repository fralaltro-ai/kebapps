"use client";

import { Suspense, useEffect } from "react";
import dynamic from "next/dynamic";
import { MapLoadingScreen } from "@/components/map/MapLoadingScreen";

const KebabMap = dynamic(() => import("@/components/KebabMap"), {
  ssr: false,
  loading: () => (
    <MapLoadingScreen title="Ricerca locali in corso..." subtitle="Caricamento mappa..." />
  ),
});

export default function MapPageClient() {
  // Locks document scroll and browser pinch/double-tap zoom on `/map`, leaving
  // pan & pinch gestures inside `.gm-style` under Google Maps' own controller.
  useEffect(() => {
    document.documentElement.classList.add("route-locked");

    const preventSafariGestureZoom = (e: Event) => {
      e.preventDefault();
    };

    const preventNonMapMultiTouch = (e: TouchEvent) => {
      if (e.touches.length <= 1) return;
      const target = e.target;
      if (target instanceof Element && target.closest(".gm-style")) return;
      e.preventDefault();
    };

    const preventNonMapWheelZoom = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      const target = e.target;
      if (target instanceof Element && target.closest(".gm-style")) return;
      e.preventDefault();
    };

    document.addEventListener("gesturestart", preventSafariGestureZoom, { passive: false });
    document.addEventListener("gesturechange", preventSafariGestureZoom, { passive: false });
    document.addEventListener("gestureend", preventSafariGestureZoom, { passive: false });
    document.addEventListener("touchmove", preventNonMapMultiTouch, { passive: false });
    document.addEventListener("wheel", preventNonMapWheelZoom, { passive: false });

    return () => {
      document.documentElement.classList.remove("route-locked");
      document.removeEventListener("gesturestart", preventSafariGestureZoom);
      document.removeEventListener("gesturechange", preventSafariGestureZoom);
      document.removeEventListener("gestureend", preventSafariGestureZoom);
      document.removeEventListener("touchmove", preventNonMapMultiTouch);
      document.removeEventListener("wheel", preventNonMapWheelZoom);
    };
  }, []);

  return (
    <Suspense
      fallback={<MapLoadingScreen title="Ricerca locali in corso..." subtitle="Caricamento mappa..." />}
    >
      <KebabMap />
    </Suspense>
  );
}
