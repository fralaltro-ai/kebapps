import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import JsonLd from "@/components/seo/JsonLd";
import {
  DEFAULT_TITLE,
  buildPageMetadata,
  buildSoftwareApplicationJsonLd,
  buildWebsiteJsonLd,
  getSiteUrl,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: { absolute: DEFAULT_TITLE },
  description:
    "Trova locali che vendono kebab e kebabbari vicino a te sulla mappa interattiva, salva voti nel diario degustazione e organizza la tua wishlist kebab offline senza account.",
  path: "/",
  ogDescription:
    "Mappa kebab, diario personale a 5 dimensioni e wishlist offline 100% local-first sul tuo dispositivo.",
});

export default function HomePage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <JsonLd data={buildWebsiteJsonLd(siteUrl)} />
      <JsonLd data={buildSoftwareApplicationJsonLd(siteUrl)} />

      <HomeClient />
    </div>
  );
}
