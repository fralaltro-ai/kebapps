import type { Metadata } from "next";
import { ProfileInfoSection } from "@/components/profile/ProfileInfoSection";
import { ProfileSubpageHeader } from "@/components/profile/ProfileSubpageHeader";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Supporto, Info e Documenti",
  description:
    "Contatti statici di supporto e accesso a Privacy Policy, Cookie & Storage Policy e Termini di Servizio di KebApps.",
  path: "/profile/info",
  ogDescription:
    "Canali statici di assistenza e informative legali di KebApps.",
  robots: {
    index: false,
    follow: true,
  },
});

export default function ProfileInfoPage() {
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <ProfileSubpageHeader
        title="Supporto, Info & Documenti"
        subtitle="Canali di contatto statici, trasparenza local-first e documentazione legale."
      />
      <ProfileInfoSection />
    </div>
  );
}
