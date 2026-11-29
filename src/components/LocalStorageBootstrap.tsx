"use client";

import { useEffect } from "react";
import { purgeExpiredGoogleCoordinates } from "@/lib/local-storage/db";

/**
 * Runs a lightweight startup sweep to clear Google-sourced coordinates past the
 * 30-day EEA limit (`GOOGLE_COORDS_TTL_MS`) and expired `map_cache` entries.
 */
export default function LocalStorageBootstrap() {
  useEffect(() => {
    void purgeExpiredGoogleCoordinates().catch(() => {
      // Ignore storage initialization failures in restricted environments
    });
  }, []);

  return null;
}
