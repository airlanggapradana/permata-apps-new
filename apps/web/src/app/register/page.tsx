import type { Metadata } from "next";
import RegisterPage from "@/components/pages/RegisterPage";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/register")!);

export default function RegisterRoutePage() {
  return <RegisterPage />;
}
