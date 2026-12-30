import type { Metadata } from "next";
import LoginPage from "@/components/pages/LoginPage";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/login")!);

export default function LoginRoutePage() {
  return <LoginPage />;
}
