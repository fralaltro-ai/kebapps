import type { Metadata } from "next";

export const DEFAULT_SITE_URL = "https://kebapps.app";
export const SITE_NAME = "KebApps";
export const DEFAULT_TITLE = "KebApps — Mappa Kebab, Diario Degustazione e Wishlist";
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image.png",
  width: 512,
  height: 512,
  alt: "KebApps",
} as const;

export interface PageMetadataOptions {
  title: string | { absolute: string };
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterDescription?: string;
  robots?: Metadata["robots"];
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  const normalized = raw.replace(/\/+$/, "");
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fallback to default site URL if NEXT_PUBLIC_SITE_URL is malformed
  }
  return DEFAULT_SITE_URL;
}

/** Builds complete Next.js page metadata preserving OpenGraph image, siteName, locale, and Twitter card fields. */
export function buildPageMetadata(options: PageMetadataOptions): Metadata {
  const resolvedOgTitle =
    options.ogTitle ??
    (typeof options.title === "string"
      ? `${options.title} | ${SITE_NAME}`
      : options.title.absolute);
  const resolvedOgDescription = options.ogDescription ?? options.description;

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: options.path,
    },
    ...(options.robots ? { robots: options.robots } : {}),
    openGraph: {
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      url: options.path,
      siteName: SITE_NAME,
      images: [{ ...DEFAULT_OG_IMAGE }],
      locale: "it_IT",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedOgTitle,
      description: options.twitterDescription ?? resolvedOgDescription,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export function buildWebsiteJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: siteUrl,
    inLanguage: "it-IT",
    description:
      "Mappa kebab e locali che vendono kebab, diario personale delle degustazioni e wishlist offline local-first.",
  };
}

export function buildSoftwareApplicationJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url: siteUrl,
    image: `${siteUrl}/opengraph-image.png`,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "All",
    browserRequirements: "Requires JavaScript, IndexedDB",
    inLanguage: "it-IT",
    isAccessibleForFree: true,
    description:
      "Web App Progressiva (PWA) 100% local-first per trovare locali che vendono kebab sulla mappa, salvare voti su carne, pane, salse e qualità/prezzo nel diario personale e gestire la wishlist offline.",
    featureList: [
      "Mappa interattiva dei locali kebab con ricerca On-Submit dietro consenso preventivo",
      "Diario personale delle degustazioni a 5 dimensioni con calcolo del Kebab Index",
      "Wishlist offline con ordinamento per distanza geodetica Haversine",
      "Archiviazione 100% locale in IndexedDB senza account e Backup JSON esportabile",
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
    },
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl,
    },
  };
}

export function buildBreadcrumbJsonLd(
  siteUrl: string,
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? siteUrl : `${siteUrl}${item.path}`,
    })),
  };
}
