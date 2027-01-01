import type { NextConfig } from "next";

import { isPreview } from "./src/lib/seo/siteUrl";

const rawApiUrl =
  process.env.BACKEND_INTERNAL_URL ||
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

const normalizedApiUrl = rawApiUrl.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  transpilePackages: ["@permata/ui"],
  serverExternalPackages: ["pg", "@neondatabase/serverless"],
  reactStrictMode: false,
  devIndicators: false,
  // Static metadata is cheap. Keep it inside <head> even on a cold render.
  htmlLimitedBots: /.*/,
  turbopack: {},
  async redirects() {
    return [{ source: "/journal", destination: "/jurnal", permanent: true }];
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      ...(isPreview() ? [{ source: "/:path*", headers: noindex }] : []),
      { source: "/api/:path*", headers: noindex },
      { source: "/health", headers: noindex },
      { source: "/manifest.webmanifest", headers: noindex },
      { source: "/tokens.css", headers: noindex },
      { source: "/:path*.html", headers: noindex },
      { source: "/_next/static/:path*", headers: noindex },
      {
        source: "/sw.js",
        headers: [
          ...noindex,
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
  async rewrites() {
    if (!normalizedApiUrl) {
      return [];
    }

    return [
      {
        source: "/api/v1/:path*",
        destination: `${normalizedApiUrl}/api/v1/:path*`,
      },
      {
        source: "/api/docs",
        destination: `${normalizedApiUrl}/api/docs`,
      },
      {
        source: "/api/docs/:path*",
        destination: `${normalizedApiUrl}/api/docs/:path*`,
      },
      {
        source: "/api/docs.json",
        destination: `${normalizedApiUrl}/api/docs.json`,
      },
      {
        source: "/health",
        destination: `${normalizedApiUrl}/health`,
      },
    ];
  },
};

export default nextConfig;
