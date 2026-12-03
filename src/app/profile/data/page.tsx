import type { Metadata } from "next";
import ProfileDataClient from "@/components/profile/ProfileDataClient";
import { ProfileSubpageHeader } from "@/components/profile/ProfileSubpageHeader";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Dati Locali, Backup JSON e Reset",
  description:
    "Visualizza lo spazio occupato in IndexedDB, esporta o importa i tuoi dati in Backup JSON o esegui il reset completo sul dispositivo.",
  path: "/profile/data",
  ogDescription:
    "Esportazione, importazione e cancellazione integrale dei dati locali di KebApps.",
  robots: {
    index: false,
    follow: true,
  },
});

export default function ProfileDataPage() {
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <ProfileSubpageHeader
        title="Dati, Backup & Reset"
        subtitle="Controlla la memoria locale IndexedDB, esporta o importa Backup JSON."
      />
      <ProfileDataClient />
    </div>
  );
}
