import type { MetadataRoute } from "next";
import { INDEXABLE_ROUTES } from "@/lib/seo/routes";
import { getSiteUrl } from "@/lib/seo/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return INDEXABLE_ROUTES.filter((route) => route.indexable).map((route) => ({
    url: `${siteUrl}${route.path === "/" ? "" : route.path}`,
    ...(route.lastModified ? { lastModified: route.lastModified } : {}),
  }));
}
