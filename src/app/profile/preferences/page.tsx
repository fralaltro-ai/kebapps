import type { Metadata } from "next";
import ProfilePreferencesClient from "@/components/profile/ProfilePreferencesClient";
import { ProfileSubpageHeader } from "@/components/profile/ProfileSubpageHeader";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Tema e Consensi Dispositivo",
  description:
    "Scegli il tema Chiaro, Scuro o Sistema e gestisci i consensi preventivi per Google Maps e Geolocalizzazione GPS su KebApps.",
  path: "/profile/preferences",
  ogDescription:
    "Preferenze aspetto e controllo granulare dei consensi Google Maps e GPS.",
  robots: {
    index: false,
    follow: true,
  },
});

export default function ProfilePreferencesPage() {
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <ProfileSubpageHeader
        title="Tema & Consensi Dispositivo"
        subtitle="Personalizza l'aspetto dell'interfaccia e gestisci le autorizzazioni locali."
      />
      <ProfilePreferencesClient />
    </div>
  );
}
