import type { Metadata } from "next";
import LandingPage from "@/components/pages/LandingPage";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/")!);

export default function HomePage() {
  return <LandingPage />;
}
