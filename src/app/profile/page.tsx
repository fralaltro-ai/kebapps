import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata, getSiteUrl } from "@/lib/seo";
import ProfileClient from "./ProfileClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Profilo, XP e Badge Locali",
  description:
    "Personalizza nickname, avatar SVG, monitora progressione XP e badge, e accedi alle impostazioni di tema, consensi, Backup JSON e informative legali di KebApps.",
  path: "/profile",
  ogDescription: "Identità locale, livelli XP, badge e hub impostazioni di KebApps.",
});

export default function ProfilePage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-6 pb-4 sm:pb-6 space-y-3.5 sm:space-y-6 animate-in fade-in duration-500 font-quicksand">
      <JsonLd
        data={buildBreadcrumbJsonLd(siteUrl, [
          { name: "Home", path: "/" },
          { name: "Profilo", path: "/profile" },
        ])}
      />
      <ProfileClient />
    </div>
  );
}
