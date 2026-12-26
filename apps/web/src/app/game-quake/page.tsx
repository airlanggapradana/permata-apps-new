import type { Metadata } from "next";
import GameQuake from "@/components/pages/GameQuake";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/game-quake")!);

export default function GameQuakePage() {
  return <GameQuake />;
}
