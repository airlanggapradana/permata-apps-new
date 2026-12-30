import type { Metadata } from "next";
import TeleScreening from "@/components/pages/TeleScreening";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/tele-screening")!);

export default function TeleScreeningPage() {
  return <TeleScreening />;
}
