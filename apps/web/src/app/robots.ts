import type { MetadataRoute } from "next";
import { getSiteUrl, isPreview } from "@/lib/seo/siteUrl";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    // Crawlers must be able to read redirects and X-Robots-Tag.
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: isPreview() ? undefined : `${siteUrl}/sitemap.xml`,
  };
}
