import type { Metadata, Viewport } from "next";
import MapConsentGate from "@/components/MapConsentGate";
import JsonLd from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata, getSiteUrl } from "@/lib/seo";
import MapPageClient from "./MapPageClient";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ea580c" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1310" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = buildPageMetadata({
  title: "Mappa Kebab Vicino a Te",
  description:
    "Esplora la mappa interattiva di KebApps per trovare locali che vendono kebab e kebabbari nella tua zona, con consenso preventivo e salvataggio locale in Diario o Wishlist.",
  path: "/map",
  ogDescription:
    "Trova kebabbari e locali che vendono kebab vicino a te sulla mappa interattiva local-first.",
});

export default function MapPage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="flex flex-col h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)] overflow-hidden relative">
      <JsonLd
        data={buildBreadcrumbJsonLd(siteUrl, [
          { name: "Home", path: "/" },
          { name: "Mappa Kebab", path: "/map" },
        ])}
      />
      <h1 className="sr-only">Mappa Kebab e Locali che Vendono Kebab</h1>
      <MapConsentGate>
        <div className="flex-1 w-full relative h-full">
          <MapPageClient />
        </div>
      </MapConsentGate>
    </div>
  );
}
