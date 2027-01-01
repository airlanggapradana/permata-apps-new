import { HOME_DESCRIPTION } from "./routes";
import { getSiteUrl } from "./siteUrl";

/** Site-wide structured data (Organization + WebSite + WebApplication). */
export function JsonLd({ siteUrl = getSiteUrl() }: { siteUrl?: string }) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "PERMATA Nusantara",
        url: siteUrl,
        logo: `${siteUrl}/permata-logo.webp`,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "PERMATA Nusantara",
        inLanguage: "id",
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "WebApplication",
        name: "PERMATA Nusantara",
        url: siteUrl,
        applicationCategory: "HealthApplication",
        operatingSystem: "Any (PWA)",
        inLanguage: "id",
        description: HOME_DESCRIPTION,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
