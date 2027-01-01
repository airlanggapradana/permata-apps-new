import type { Metadata } from "next";
import { JsonLd } from "@/lib/seo/JsonLd";
import { isPreview } from "@/lib/seo/siteUrl";
import LandingPage from "@/components/pages/LandingPage";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = {
  ...buildPageMetadata(getRouteByPath("/")!),
  verification: isPreview() ? undefined : {
    google: process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined,
    other: process.env.BING_SITE_VERIFICATION?.trim()
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION.trim() }
      : undefined,
  },
};

export default function HomePage() {
  return (
    <>
      <LandingPage />
      <JsonLd />
    </>
  );
}
