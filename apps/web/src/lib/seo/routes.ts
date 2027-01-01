import type { Metadata } from "next";
import { getSiteUrl, isPreview } from "./siteUrl";

export interface SeoRoute {
  path: string;
  title: string;
  description?: string;
  indexable: boolean;
  lastModified?: string;
}

export const SITE_NAME = "PERMATA Nusantara";

export const HOME_DESCRIPTION =
  "Dukungan psikososial pascabencana untuk anak dan keluarga. Pelajari Psychological First Aid (PFA) dan kesiapsiagaan bencana bersama komunitas Aceh dan Kalimantan.";

export const OFFLINE_DESCRIPTION =
  "Simpan panduan keselamatan offline untuk gempa dan banjir. Pelajari pertolongan psikologis awal (PFA), siapkan tas siaga dan temukan kontak darurat tanpa login.";

/** The only two indexable routes. */
export const INDEXABLE_ROUTES: SeoRoute[] = [
  {
    path: "/",
    title: "Dukungan Psikososial Anak Pascabencana | PERMATA Nusantara",
    description: HOME_DESCRIPTION,
    indexable: true,
  },
  {
    path: "/offline-survival",
    title: "Panduan Keselamatan Bencana Offline dan PFA",
    description: OFFLINE_DESCRIPTION,
    indexable: true,
  },
];

/** Everything else: noindex, excluded from sitemap, no dedicated OG image. */
export const NOINDEX_ROUTES: SeoRoute[] = [
  { path: "/dashboard", title: "Dasbor", indexable: false },
  { path: "/jurnal", title: "Jurnal", indexable: false },
  { path: "/journal", title: "Jurnal", indexable: false },
  { path: "/safety-passport", title: "Paspor Keselamatan", indexable: false },
  { path: "/ai-companion", title: "Teman AI", indexable: false },
  { path: "/tele-screening", title: "Tele-Skrining", indexable: false },
  { path: "/login", title: "Masuk", indexable: false },
  { path: "/register", title: "Daftar", indexable: false },
  { path: "/game-quake", title: "Game Gempa", indexable: false },
  { path: "/game-healing", title: "Game Penyembuhan", indexable: false },
  { path: "/game-breath", title: "Game Pernapasan", indexable: false },
  { path: "/game-siagaminang", title: "Game Siaga Minang", indexable: false },
  { path: "/game-adventure", title: "Game Petualangan", indexable: false },
  { path: "/roleplay", title: "Roleplay", indexable: false },
];

export const ALL_ROUTES: SeoRoute[] = [...INDEXABLE_ROUTES, ...NOINDEX_ROUTES];

export function getRouteByPath(path: string): SeoRoute | undefined {
  return ALL_ROUTES.find((r) => r.path === path);
}

/**
 * Build `Metadata` for a registry route.
 * Production uses file-based social images. Next substitutes the branch
 * origin for those images on preview, so pin their URLs there only.
 */
export function buildPageMetadata(
  route: SeoRoute | undefined,
  siteUrl: string = getSiteUrl(),
): Metadata {
  if (!route) return { robots: { index: false, follow: false } };
  const preview = isPreview();
  const url = `${siteUrl}${route.path === "/" ? "" : route.path}`;
  const title =
    route.path === "/"
      ? { absolute: route.title }
      : route.title;

  if (!route.indexable || !INDEXABLE_ROUTES.some((r) => r.path === route.path)) {
    return {
      title,
      ...(route.description ? { description: route.description } : {}),
      robots: { index: false, follow: false },
    };
  }

  return {
    title,
    description: route.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      ...(preview && { images: [`${url}/opengraph-image`] }),
      locale: "id_ID",
      url,
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
    },
    twitter: {
      card: "summary_large_image",
      ...(preview && { images: [`${url}/twitter-image`] }),
      title: route.title,
      description: route.description,
    },
    robots: preview ? { index: false, follow: false } : { index: true, follow: true },
  };
}
