"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Bookmark, Star } from "lucide-react";

export type PersonalPinStatus = "unvisited" | "wishlist" | "visited";
export type PinDensity = "compact" | "normal";

interface DynamicShopPinProps {
  status?: PersonalPinStatus;
  personalRating?: number | null;
  inWishlist?: boolean;
  isSelected?: boolean;
  density?: PinDensity;
  shopLabel?: string | null;
}

export function DynamicShopPin({
  status = "unvisited",
  personalRating = null,
  inWishlist = false,
  isSelected = false,
  density = "normal",
  shopLabel = null,
}: DynamicShopPinProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const markerSrc =
    mounted && resolvedTheme === "dark" ? "/icons/kebab-marker-dark.svg" : "/icons/kebab-marker.svg";

  const pinSize = isSelected
    ? density === "compact"
      ? 42
      : 46
    : status === "visited"
      ? density === "compact"
        ? 36
        : 42
      : status === "wishlist"
        ? density === "compact"
          ? 34
          : 40
        : density === "compact"
          ? 30
          : 36;

  const headRingClass =
    status === "visited"
      ? "ring-2 ring-emerald-500 bg-emerald-500/15"
      : status === "wishlist"
        ? "ring-2 ring-amber-500 bg-amber-500/15"
        : isSelected
          ? "ring-2 ring-primary bg-primary/15"
          : "";

  const statusLabel =
    status === "visited"
      ? "Locale visitato nel diario"
      : status === "wishlist"
        ? "Locale salvato in wishlist"
        : "Locale non ancora visitato";

  const cleanedLabel = shopLabel?.trim() || "";
  const accessibleLabel = cleanedLabel ? `${statusLabel}: ${cleanedLabel}` : statusLabel;

  return (
    <div
      className="relative w-11 h-11 flex items-end justify-center group cursor-pointer transition-transform duration-150 flat-press pointer-events-auto select-none font-quicksand"
      role="button"
      tabIndex={0}
      aria-label={accessibleLabel}
      data-pin-status={status}
      data-pin-density={density}
      data-pin-size={pinSize}
    >
      <div
        className="relative flex items-end justify-center transition-all duration-150"
        style={{ width: pinSize, height: pinSize }}
      >
        {status === "visited" && (
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-600 text-white border border-card shadow-flat text-[10px] font-black leading-none whitespace-nowrap">
            <Star className="size-2.5 fill-current shrink-0" />
            <span>
              {typeof personalRating === "number" && Number.isFinite(personalRating)
                ? personalRating.toFixed(1)
                : "OK"}
            </span>
            {inWishlist && <Bookmark className="size-2.5 fill-current ml-0.5 shrink-0" />}
          </div>
        )}

        {status === "wishlist" && (
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center size-5 rounded-full bg-amber-500 text-white border border-card shadow-flat">
            <Bookmark className="size-2.5 fill-current" />
          </div>
        )}

        {headRingClass && (
          <span
            aria-hidden="true"
            className={`absolute top-[4%] left-1/2 -translate-x-1/2 w-[67%] h-[67%] rounded-full pointer-events-none z-0 ${headRingClass}`}
          />
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={markerSrc}
          alt={accessibleLabel}
          width={pinSize}
          height={pinSize}
          style={{ width: pinSize, height: pinSize }}
          className="relative z-10 pointer-events-none drop-shadow-md select-none"
        />
      </div>
    </div>
  );
}
