type Env = Record<string, string | undefined>;

/**
 * Canonical origin for SEO metadata.
 * Mirrors the Vercel env chain in src/lib/betterAuth.ts (without refactor):
 * VERCEL_PROJECT_PRODUCTION_URL -> VERCEL_URL -> http://localhost:3000.
 * Pure function of env so it can be unit-tested with stubbed env objects.
 */
export function getSiteUrl(env: Env = process.env): string {
  const prod = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prod) {
    return `https://${prod.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  const vercelUrl = env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export const SITE_URL = getSiteUrl();
