import type { Metadata } from "next";
import GameAdventure from "@/components/pages/GameAdventure";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/game-adventure")!);

export default function GameAdventurePage() {
  return <GameAdventure />;
}
