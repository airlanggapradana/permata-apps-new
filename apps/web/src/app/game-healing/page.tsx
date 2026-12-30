import type { Metadata } from "next";
import GameHealing from "@/components/pages/GameHealing";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/game-healing")!);

export default function GameHealingPage() {
  return <GameHealing />;
}
