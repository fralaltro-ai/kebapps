"use client";

import React, { useCallback, useRef, useState } from "react";
import { CircleHelp } from "lucide-react";
import { InfoDialog, type InfoAccentTheme, type SectionInfoItem } from "./InfoDialog";
import { triggerHaptic } from "@/lib/haptics";

export type { SectionInfoItem };

export interface SectionInfoButtonProps {
  title: string;
  subtitle?: string;
  items: SectionInfoItem[];
  footerNote?: string;
  ariaLabel?: string;
  className?: string;
  buttonSize?: "sm" | "md";
  testId?: string;
  accent?: InfoAccentTheme;
  badgeLabel?: string;
}

export function SectionInfoButton({
  title,
  subtitle,
  items,
  footerNote,
  ariaLabel,
  className = "",
  buttonSize = "md",
  testId,
  accent = "primary",
  badgeLabel = "Guida Rapida",
}: SectionInfoButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);

  const handleOpen = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggerHaptic("light");
    setIsOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const hitClasses = buttonSize === "sm" ? "size-11 sm:size-8 -my-1.5 sm:my-0" : "size-11 sm:size-9 -my-1 sm:my-0";
  const visualClasses = buttonSize === "sm" ? "size-8" : "size-9";
  const iconClasses = buttonSize === "sm" ? "size-3.5" : "size-4";

  return (
    <>
      <button
        ref={triggerButtonRef}
        type="button"
        onClick={handleOpen}
        aria-label={ariaLabel ?? `Informazioni su ${title}`}
        data-testid={testId}
        className={`group inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-colors flat-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${hitClasses} ${className}`}
      >
        <span
          className={`rounded-full bg-muted/70 group-hover:bg-muted border border-border flex items-center justify-center transition-colors ${visualClasses}`}
        >
          <CircleHelp className={iconClasses} />
        </span>
      </button>
      <InfoDialog
        isOpen={isOpen}
        onClose={handleClose}
        title={title}
        subtitle={subtitle}
        badgeLabel={badgeLabel}
        items={items}
        footerNote={footerNote}
        accent={accent}
        restoreFocusTo={triggerButtonRef}
      />
    </>
  );
}
