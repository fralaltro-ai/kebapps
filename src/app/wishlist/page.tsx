import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata, getSiteUrl } from "@/lib/seo";
import WishlistClient from "./WishlistClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Wishlist Kebab Offline",
  description:
    "Organizza la lista desideri dei locali che vendono kebab da provare con note personali, ordinamento per distanza GPS 100% offline e conversione immediata nel Diario.",
  path: "/wishlist",
  ogDescription:
    "Lista desideri offline per kebabbari e locali da provare con calcolo distanza Haversine sul dispositivo.",
});

export default function WishlistPage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <JsonLd
        data={buildBreadcrumbJsonLd(siteUrl, [
          { name: "Home", path: "/" },
          { name: "Wishlist", path: "/wishlist" },
        ])}
      />
      <WishlistClient />

      <section
        aria-label="Informazioni sulla Wishlist offline"
        className="bg-card p-3.5 sm:p-5 rounded-3xl border border-border shadow-flat flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
      >
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="size-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Bookmark className="size-4" />
          </div>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            La Wishlist salva in locale i kebabbari che vuoi provare, calcola le distanze offline con la formula geodetica di Haversine e si converte con un tocco in una voce del Diario.
          </p>
        </div>
        <Link
          href="/diary"
          className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:p-0 rounded-xl bg-primary/10 sm:bg-transparent text-xs font-black uppercase tracking-wider text-primary hover:underline inline-flex items-center justify-center w-full sm:w-auto shrink-0"
        >
          Apri Diario
        </Link>
      </section>
    </div>
  );
}
