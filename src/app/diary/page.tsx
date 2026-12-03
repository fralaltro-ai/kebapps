import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata, getSiteUrl } from "@/lib/seo";
import DiaryClient from "./DiaryClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Diario Kebab e Kebab Index",
  description:
    "Registra i tuoi voti su carne, pane, salse, qualità/prezzo e location nel diario kebab personale di KebApps. Dati salvati solo sul tuo dispositivo con calcolo del Kebab Index.",
  path: "/diary",
  ogDescription:
    "Valuta i migliori kebab e conserva le tue recensioni private in locale sul dispositivo.",
});

export default function DiaryPage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <JsonLd
        data={buildBreadcrumbJsonLd(siteUrl, [
          { name: "Home", path: "/" },
          { name: "Diario Personale", path: "/diary" },
        ])}
      />
      <DiaryClient />

      <section
        aria-label="Informazioni sul Diario Personale"
        className="bg-card p-3.5 sm:p-5 rounded-3xl border border-border shadow-flat flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
      >
        <div className="flex items-start gap-2.5 sm:gap-3">
          <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <BookOpen className="size-4" />
          </div>
          <p className="text-xs text-muted-foreground font-medium leading-relaxed">
            Il Diario KebApps valuta ogni kebab su 5 dimensioni (carne, pane, salse, qualità/prezzo e location), calcola il Kebab Index e resta privato nel browser tramite IndexedDB.
          </p>
        </div>
        <Link
          href="/map"
          className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:p-0 rounded-xl bg-primary/10 sm:bg-transparent text-xs font-black uppercase tracking-wider text-primary hover:underline inline-flex items-center justify-center w-full sm:w-auto shrink-0"
        >
          Trova locali su Mappa
        </Link>
      </section>
    </div>
  );
}
