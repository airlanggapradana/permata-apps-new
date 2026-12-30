import type { Metadata } from "next";
import { getSiteUrl } from "./siteUrl";

export type ChangeFrequency =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never";

export interface SeoRoute {
  path: string;
  title: string;
  description?: string;
  indexable: boolean;
  priority: number;
  changeFrequency: ChangeFrequency;
}

export const SITE_NAME = "PERMATA Nusantara";

export const HOME_DESCRIPTION =
  "Mendampingi kesiapsiagaan darurat, Psychological First Aid (PFA), dan pertumbuhan pascatrauma (Post-Traumatic Growth) melalui kearifan lokal Aceh dan Kalimantan yang berakar kasih.";

const OFFLINE_DESCRIPTION =
  "Panduan keselamatan fisik dan pertolongan psikologis awal (PFA) saat bencana yang dapat diakses tanpa koneksi internet dan tanpa login.";

/** The only two indexable routes. */
export const INDEXABLE_ROUTES: SeoRoute[] = [
  {
    path: "/",
    title: "PERMATA Nusantara | Ekosistem Resiliensi & PFA Ramah Anak Pascabencana",
    description: HOME_DESCRIPTION,
    indexable: true,
    priority: 1.0,
    changeFrequency: "monthly",
  },
  {
    path: "/offline-survival",
    title: "Panduan Siaga Offline",
    description: OFFLINE_DESCRIPTION,
    indexable: true,
    priority: 0.8,
    changeFrequency: "weekly",
  },
];

/** Everything else: noindex, excluded from sitemap, no dedicated OG image. */
export const NOINDEX_ROUTES: SeoRoute[] = [
  { path: "/dashboard", title: "Dasbor", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/jurnal", title: "Jurnal", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/journal", title: "Jurnal", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/safety-passport", title: "Paspor Keselamatan", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/ai-companion", title: "Teman AI", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/tele-screening", title: "Tele-Skrining", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/login", title: "Masuk", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/register", title: "Daftar", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/game-quake", title: "Game Gempa", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/game-healing", title: "Game Penyembuhan", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/game-breath", title: "Game Pernapasan", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/game-siagaminang", title: "Game Siaga Minang", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/game-adventure", title: "Game Petualangan", indexable: false, priority: 0, changeFrequency: "never" },
  { path: "/roleplay", title: "Roleplay", indexable: false, priority: 0, changeFrequency: "never" },
];

export const ALL_ROUTES: SeoRoute[] = [...INDEXABLE_ROUTES, ...NOINDEX_ROUTES];

export function getRouteByPath(path: string): SeoRoute | undefined {
  return ALL_ROUTES.find((r) => r.path === path);
}

/**
 * Build `Metadata` for a registry route.
 * Deliberately never sets `openGraph.images` / `twitter.images`:
 * the colocated opengraph-image.tsx / twitter-image.tsx file conventions
 * own the images, and setting `images` (even via a shared object) would
 * override them (see Next docs "Precedence with metadata exports").
 */
export function buildPageMetadata(
  route: SeoRoute,
  siteUrl: string = getSiteUrl(),
): Metadata {
  const url = `${siteUrl}${route.path === "/" ? "" : route.path}`;
  const title =
    route.path === "/"
      ? { absolute: route.title }
      : route.title;

  if (!route.indexable) {
    return {
      title,
      ...(route.description ? { description: route.description } : {}),
      robots: { index: false, follow: false },
    };
  }

  return {
    title,
    description: route.description,
    alternates: { canonical: route.path },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url,
      siteName: SITE_NAME,
      title: route.title,
      description: route.description,
    },
    twitter: {
      card: "summary_large_image",
      title: route.title,
      description: route.description,
    },
    robots: { index: true, follow: true },
  };
}
