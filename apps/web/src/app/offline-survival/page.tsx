import type { Metadata } from "next";
import OfflineSurvival from "@/components/pages/OfflineSurvival";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(
  getRouteByPath("/offline-survival")!,
);

export default function OfflineSurvivalPage() {
  return <OfflineSurvival />;
}
