import type { Metadata } from "next";
import AiCompanion from "@/components/pages/AiCompanion";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/ai-companion")!);

export default function AiCompanionPage() {
  return <AiCompanion />;
}
