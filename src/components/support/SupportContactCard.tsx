"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";

const DEFAULT_SUPPORT_EMAIL = "support@kebapps.app";
const DEFAULT_SUPPORT_SUBJECT = "[KebApps] Supporto / Segnalazione";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getSupportContactEmail(): string {
  let configured = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "").trim();
  if (
    configured.length >= 2 &&
    ((configured.startsWith('"') && configured.endsWith('"')) ||
      (configured.startsWith("'") && configured.endsWith("'")))
  ) {
    configured = configured.slice(1, -1).trim();
  }
  return EMAIL_REGEX.test(configured) ? configured : DEFAULT_SUPPORT_EMAIL;
}

interface SupportContactCardProps {
  variant?: "card" | "inline";
  subject?: string;
}

/**
 * Static/SSR-readable controller and support contact block.
 * Renders the email address directly in HTML without third-party anti-bot scripts
 * so it remains readable offline and with content blockers (Art. 12 & 13 GDPR).
 */
export function SupportContactCard({
  variant = "card",
  subject = DEFAULT_SUPPORT_SUBJECT,
}: SupportContactCardProps) {
  const email = getSupportContactEmail();
  const mailtoHref = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
  const [copied, setCopied] = useState(false);
  const mountedRef = useRef(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(email);
      if (!mountedRef.current) return;
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 2000);
    } catch {
      // Clipboard API unavailable or blocked; email remains selectable in text.
    }
  }, [email]);

  const isInline = variant === "inline";

  return (
    <div
      data-testid="support-contact-card"
      className={`rounded-2xl border border-border bg-card font-quicksand ${
        isInline ? "mt-2.5 p-3 space-y-2.5" : "p-3.5 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          Recapito email diretto
        </span>
        <span
          data-testid="support-contact-email"
          className="text-xs font-black text-foreground select-all break-all"
        >
          {email}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        <a
          href={mailtoHref}
          data-testid="support-mailto-link"
          className="min-h-[44px] px-3 sm:px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-black uppercase tracking-wider shadow-flat flat-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Mail className="size-3.5 shrink-0" />
          <span>Scrivi email</span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopyEmail()}
          data-testid="support-copy-email-btn"
          aria-label="Copia indirizzo email"
          className="min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs font-black uppercase tracking-wider flat-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Copiato</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5 shrink-0" />
              <span>
                Copia<span className="hidden sm:inline"> indirizzo</span>
              </span>
            </>
          )}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Indirizzo email copiato negli appunti." : ""}
      </span>
    </div>
  );
}
