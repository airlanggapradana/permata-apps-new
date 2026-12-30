import type { Metadata } from "next";
import GameSiagaMinang from "@/components/pages/GameSiagaMinang";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/game-siagaminang")!);

export default function GameSiagaMinangPage() {
  return <GameSiagaMinang />;
}
