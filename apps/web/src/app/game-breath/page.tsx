import type { Metadata } from "next";
import GameBreathing from "@/components/pages/GameBreathing";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/game-breath")!);

export default function GameBreathingPage() {
  return <GameBreathing />;
}
