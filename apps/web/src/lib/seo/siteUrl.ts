type Env = Record<string, string | undefined>;

// Verified production domain for this project. Never infer it from a request
// Host, a branch URL or VERCEL_URL (unique even on production deployments).
const PRODUCTION_ORIGIN = "https://www.permataku.id";

function publicOrigin(value?: string): string | undefined {
  const input = value?.trim();
  if (!input || !/^(?:https?:\/\/)?[a-z0-9.-]+\/*$/i.test(input)) return;
  try {
    const url = new URL(input.includes("://") ? input : `https://${input}`);
    const host = url.hostname;
    if (
      host.length > 253 ||
      !host.includes(".") ||
      host.split(".").some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
      /\.(?:\d+|localhost|local|internal)$/.test(host)
    ) return;
    return `https://${host}`;
  } catch {
    return;
  }
}

export function isPreview(env: Env = process.env): boolean {
  return env.SEO_NOINDEX === "true" ||
    [env.VERCEL_ENV, env.VERCEL_TARGET_ENV].some(
      (target) => Boolean(target && target !== "production"),
    );
}

export function getSiteUrl(env: Env = process.env): string {
  const temporary = [env.VERCEL_URL, env.VERCEL_BRANCH_URL].map(publicOrigin);
  for (const value of [env.SEO_SITE_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
    const origin = publicOrigin(value);
    if (origin && !temporary.includes(origin)) return origin;
  }
  if (env.NODE_ENV === "development" && !env.VERCEL && !isPreview(env)) {
    return "http://localhost:3000";
  }
  return PRODUCTION_ORIGIN;
}
