import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/siteUrl";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /journal is the duplicate alias of /jurnal (both noindex regardless;
      // blocking crawl via disallow is intentional for the alias only).
      disallow: ["/api/", "/journal"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
