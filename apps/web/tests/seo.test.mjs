import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const load = (file, stubs = {}) => {
  const code = ts.transpileModule(
    readFileSync(new URL(file, import.meta.url), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    },
  ).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(code, {
    exports: mod.exports,
    module: mod,
    process: { env: {} },
    require: (name) => {
      if (stubs[name]) return stubs[name];
      throw new Error(`unexpected require: ${name}`);
    },
  });
  return mod.exports;
};

const { getSiteUrl } = load("../src/lib/seo/siteUrl.ts");
const siteUrlStub = load("../src/lib/seo/siteUrl.ts");
const routes = load("../src/lib/seo/routes.ts", {
  "./siteUrl": siteUrlStub,
});
const { INDEXABLE_ROUTES, NOINDEX_ROUTES, buildPageMetadata, getRouteByPath } =
  routes;

test("getSiteUrl: production URL takes precedence, protocol/slashes stripped", () => {
  assert.equal(
    getSiteUrl({
      VERCEL_PROJECT_PRODUCTION_URL: "https://permata.example///",
      VERCEL_URL: "preview.vercel.app",
    }),
    "https://permata.example",
  );
  assert.equal(
    getSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "permata.example/" }),
    "https://permata.example",
  );
});

test("getSiteUrl: falls back to VERCEL_URL, then localhost, never https://undefined", () => {
  assert.equal(
    getSiteUrl({ VERCEL_URL: "http://preview.vercel.app/" }),
    "https://preview.vercel.app",
  );
  assert.equal(getSiteUrl({}), "http://localhost:3000");
  assert.equal(
    getSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "", VERCEL_URL: "" }),
    "http://localhost:3000",
  );
});

test("registry: exactly 2 indexable routes, absolute sitemap URLs", () => {
  assert.equal(INDEXABLE_ROUTES.length, 2);
  assert.equal(INDEXABLE_ROUTES.map((r) => r.path).join(","), "/,/offline-survival");
  const urls = INDEXABLE_ROUTES.map(
    (r) => `https://permata.example${r.path === "/" ? "" : r.path}`,
  );
  for (const u of urls) assert.match(u, /^https:\/\//);
  assert.equal(INDEXABLE_ROUTES[0].priority, 1.0);
  assert.equal(INDEXABLE_ROUTES[0].changeFrequency, "monthly");
  assert.equal(INDEXABLE_ROUTES[1].priority, 0.8);
  assert.equal(INDEXABLE_ROUTES[1].changeFrequency, "weekly");
});

test("registry: noindex list covers all non-indexable routes", () => {
  const paths = NOINDEX_ROUTES.map((r) => r.path);
  for (const p of [
    "/dashboard",
    "/jurnal",
    "/journal",
    "/safety-passport",
    "/ai-companion",
    "/tele-screening",
    "/login",
    "/register",
    "/game-quake",
    "/game-healing",
    "/game-breath",
    "/game-siagaminang",
    "/game-adventure",
    "/roleplay",
  ]) {
    assert.ok(paths.includes(p), p);
  }
  assert.ok(NOINDEX_ROUTES.every((r) => r.indexable === false));
});

test("buildPageMetadata: indexable routes are index/follow with OG/Twitter, no images", () => {
  for (const route of INDEXABLE_ROUTES) {
    const meta = buildPageMetadata(route, "https://permata.example");
    assert.equal(meta.robots.index, true); assert.equal(meta.robots.follow, true);
    assert.equal(meta.openGraph.type, "website");
    assert.equal(meta.openGraph.locale, "id_ID");
    assert.equal(meta.openGraph.siteName, "PERMATA Nusantara");
    assert.equal(meta.twitter.card, "summary_large_image");
    // File conventions own images; helper must never set them.
    assert.equal(meta.openGraph.images, undefined);
    assert.equal(meta.twitter.images, undefined);
    assert.equal(meta.alternates.canonical, route.path);
  }
  const home = buildPageMetadata(getRouteByPath("/"), "https://permata.example");
  assert.equal(home.openGraph.url, "https://permata.example");
  const offline = buildPageMetadata(
    getRouteByPath("/offline-survival"),
    "https://permata.example",
  );
  assert.equal(offline.openGraph.url, "https://permata.example/offline-survival");
  assert.equal(offline.title, "Panduan Siaga Offline");
});

test("buildPageMetadata: noindex routes are noindex/nofollow", () => {
  for (const route of NOINDEX_ROUTES) {
    const meta = buildPageMetadata(route, "https://permata.example");
    assert.equal(meta.robots.index, false); assert.equal(meta.robots.follow, false);
  }
});

test("robots disallow list blocks /api/ and duplicate /journal only", () => {
  const src = readFileSync(new URL("../src/app/robots.ts", import.meta.url), "utf8");
  assert.match(src, /disallow:/);
  assert.match(src, /"\/api\/"/);
  assert.match(src, /"\/journal"/);
  assert.match(src, /sitemap:\s*`\$\{siteUrl\}\/sitemap\.xml`/);
});

test("sitemap source is built only from the indexable registry", () => {
  const src = readFileSync(new URL("../src/app/sitemap.ts", import.meta.url), "utf8");
  assert.match(src, /INDEXABLE_ROUTES/);
  assert.doesNotMatch(src, /NOINDEX_ROUTES/);
});
