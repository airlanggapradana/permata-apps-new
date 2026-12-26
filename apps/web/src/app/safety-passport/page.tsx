import type { Metadata } from "next";
import SafetyPassportPage from "@/components/pages/SafetyPassportPage";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/safety-passport")!);

export default function SafetyPassportRoutePage() {
  return <SafetyPassportPage />;
}
