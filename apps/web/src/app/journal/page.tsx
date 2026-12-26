import type { Metadata } from "next";
import Journal from "@/components/pages/Journal";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/journal")!);

export default function JournalPage() {
  return <Journal />;
}

