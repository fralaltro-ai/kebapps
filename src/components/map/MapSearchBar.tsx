"use client";

import React from "react";
import { Search, X } from "lucide-react";

interface MapSearchBarProps {
  searchQuery: string;
  isSearching: boolean;
  searchError: string | null;
  topOffset: number;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (e?: React.FormEvent | React.KeyboardEvent) => void;
  onClear: () => void;
}

export default function MapSearchBar({
  searchQuery,
  isSearching,
  searchError,
  topOffset,
  onSearchChange,
  onSearchSubmit,
  onClear,
}: MapSearchBarProps) {
  return (
    <div
      className="absolute left-1/2 transform -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md font-quicksand"
      style={{ top: topOffset }}
    >
      <form onSubmit={onSearchSubmit} className="relative w-full group">
        <input
          type="text"
          aria-label="Cerca luogo o indirizzo"
          aria-invalid={Boolean(searchError)}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cerca un luogo o indirizzo (es. Milano)..."
          className="w-full h-12 pl-4 pr-24 bg-card/95 backdrop-blur-2xl border-2 border-primary/20 rounded-2xl shadow-dropdown text-base sm:text-sm font-bold text-foreground focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none placeholder:text-muted-foreground"
        />
        
        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {searchQuery && !isSearching && (
            <button 
              type="button"
              onClick={onClear}
              className="size-11 sm:size-9 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors flat-press rounded-xl"
              aria-label="Cancella testo di ricerca"
            >
              <X className="size-4" />
            </button>
          )}
          {isSearching ? (
            <div className="size-11 sm:size-9 flex items-center justify-center">
              <div className="size-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <button 
              type="submit"
              className="size-11 sm:size-9 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors flat-press rounded-xl"
              aria-label="Esegui ricerca"
            >
              <Search className="size-5" />
            </button>
          )}
        </div>

        {searchError && (
          <div
            role="alert"
            className="absolute top-full mt-2 left-0 right-0 bg-destructive text-destructive-foreground px-4 py-3 rounded-2xl text-xs font-bold shadow-dropdown animate-in fade-in slide-in-from-top-2"
          >
            {searchError}
          </div>
        )}
      </form>
    </div>
  );
}
