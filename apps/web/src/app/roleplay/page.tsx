import type { Metadata } from "next";
import RoleplayPsy from "@/components/pages/RoleplayPsy";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/roleplay")!);

export default function RoleplayPage() {
  return <RoleplayPsy />;
}
