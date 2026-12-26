import type { Metadata } from "next";
import DashboardPage from "@/components/pages/Dashboard";
import { buildPageMetadata, getRouteByPath } from "@/lib/seo/routes";

export const metadata: Metadata = buildPageMetadata(getRouteByPath("/dashboard")!);

export default function Dashboard() {
  return <DashboardPage />;
}
