import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const load = (file, stubs = {}, env = {}) => {
  const code = ts.transpileModule(
    readFileSync(new URL(file, import.meta.url), "utf8"),
    {
      fileName: file,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.React,
        module: ts.ModuleKind.CommonJS,
      },
    },
  ).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(code, {
    exports: mod.exports,
    module: mod,
    process: { env },
    URL,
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

test("production origins are normalized and never taken from preview URLs", () => {
  const prod = "https://www.permataku.id";
  assert.equal(getSiteUrl({ NODE_ENV: "development" }), "http://localhost:3000");
  assert.equal(getSiteUrl({ NODE_ENV: "production" }), prod);
  assert.equal(getSiteUrl({ VERCEL_ENV: "preview", VERCEL_URL: "temp.vercel.app" }), prod);
  assert.equal(getSiteUrl({
    SEO_SITE_URL: " http://PERMATA.example/// ",
    VERCEL_PROJECT_PRODUCTION_URL: "other.example",
  }), "https://permata.example");
  for (const invalid of [
    "localhost", "http://127.0.0.1", "https://[::1]", "bad host",
    "https://app.example/path", "https://app.example?test", "user@host.example",
    "https://app.example#hash", "file://host.example", "javascript:bad",
    "app..example", "https://app.example:3000", "tmp.vercel.app", "staging.example",
  ]) {
    assert.equal(getSiteUrl({
      SEO_SITE_URL: invalid,
      VERCEL_PROJECT_PRODUCTION_URL: "main.example",
      VERCEL_URL: "tmp.vercel.app",
      VERCEL_BRANCH_URL: "staging.example",
    }), "https://main.example", invalid);
  }
});

test("registry covers every App Router page exactly once", () => {
  const files = readdirSync(new URL("../src/app/", import.meta.url), { recursive: true });
  const paths = files.map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /(^|\/)page\.[jt]sx?$/.test(file))
    .map((file) => "/" + file.split("/").slice(0, -1).filter((part) => !part.startsWith("(")).join("/"));
  assert.deepEqual(Array.from(routes.ALL_ROUTES, (r) => r.path).sort(), paths.sort());
  assert.deepEqual(Array.from(INDEXABLE_ROUTES, (r) => r.path), ["/", "/offline-survival"]);
  for (const path of paths) {
    const page = readFileSync(new URL("../src/app" + (path === "/" ? "" : path) + "/page.tsx", import.meta.url), "utf8");
    assert.ok(page.includes('getRouteByPath("' + path + '")'), path);
  }
});

test("layout and unclassified pages are closed to indexing by default", () => {
  const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /robots: \{ index: false, follow: false \}/);
  assert.doesNotMatch(layout, /@vercel\/analytics/);
  assert.equal(buildPageMetadata(getRouteByPath("/new")).robots.index, false);
  for (const route of [...NOINDEX_ROUTES, { path: "/new", title: "New", indexable: true }]) {
    const meta = buildPageMetadata(route);
    assert.equal(meta.robots.index, false, route.path);
    assert.equal(meta.robots.follow, false, route.path);
    assert.equal(meta.alternates, undefined);
  }
});

test("preview and custom staging disable indexing but retain production URLs", () => {
  for (const env of [{ VERCEL_ENV: "preview" }, { VERCEL_TARGET_ENV: "qa" }, { SEO_NOINDEX: "true" }]) {
    const site = load("../src/lib/seo/siteUrl.ts", {}, { ...env, SEO_SITE_URL: "main.example" });
    const preview = load("../src/lib/seo/routes.ts", { "./siteUrl": site });
    for (const route of INDEXABLE_ROUTES) {
      const meta = preview.buildPageMetadata(route);
      assert.equal(meta.robots.index, false);
      assert.equal(meta.robots.follow, false);
      assert.match(meta.alternates.canonical, /^https:\/\/main\.example/);
      assert.equal(meta.openGraph.url, meta.alternates.canonical);
      assert.equal(meta.openGraph.images[0], meta.openGraph.url + "/opengraph-image");
    }
    assert.equal(load("../src/app/robots.ts", { "@/lib/seo/siteUrl": site }).default().sitemap, undefined);
  }
});

test("sitemap and robots use the same canonical origin and allow crawlers to read noindex", () => {
  const stubs = { "@/lib/seo/siteUrl": siteUrlStub, "@/lib/seo/routes": routes };
  const sitemap = load("../src/app/sitemap.ts", stubs).default();
  const robots = load("../src/app/robots.ts", stubs).default();
  assert.equal(robots.rules.allow, "/");
  assert.equal(robots.rules.disallow, undefined);
  assert.equal(robots.sitemap, getSiteUrl() + "/sitemap.xml");
  assert.deepEqual(Array.from(sitemap, (r) => r.url), [getSiteUrl(), getSiteUrl() + "/offline-survival"]);
  for (const entry of sitemap) assert.deepEqual(Object.keys(entry), ["url"]);
});

test("every static HTML entry is explicitly excluded and preview assets are absent", () => {
  const dir = new URL("../public/", import.meta.url);
  const html = readdirSync(dir, { recursive: true }).filter((path) => /\.html?$/i.test(path));
  assert.ok(!html.includes("preview-landing.html"));
  for (const path of html) {
    assert.match(readFileSync(new URL(path.replaceAll("\\", "/"), dir), "utf8"), /name="robots" content="noindex, nofollow"/);
  }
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
    assert.equal(meta.alternates.canonical, meta.openGraph.url);
  }
  const home = buildPageMetadata(getRouteByPath("/"), "https://permata.example");
  assert.equal(home.openGraph.url, "https://permata.example");
  const offline = buildPageMetadata(
    getRouteByPath("/offline-survival"),
    "https://permata.example",
  );
  assert.equal(offline.openGraph.url, "https://permata.example/offline-survival");
  assert.equal(offline.title, "Panduan Keselamatan Bencana Offline dan PFA");
});

test("buildPageMetadata: noindex routes are noindex/nofollow", () => {
  for (const route of NOINDEX_ROUTES) {
    const meta = buildPageMetadata(route, "https://permata.example");
    assert.equal(meta.robots.index, false); assert.equal(meta.robots.follow, false);
  }
});


test("page metadata loads without reading social image fonts or icons", () => {
  for (const prefix of ["", "offline-survival/"]) {
    const mod = load("../src/app/" + prefix + "opengraph-image.tsx", {
      "node:fs/promises": { readFile() { assert.fail("asset read during import"); } },
      "node:path": {},
      "next/og": {},
      "@/lib/seo/OgImage": {},
      "@/lib/seo/routes": routes,
    });
    assert.equal(mod.size.width, 1200);
    assert.equal(typeof mod.default, "function");
  }
});

// Opt in to a running local "next start" instance. Never query real user data.
if (process.env.SEO_TEST_URL) {
  const base = new URL(process.env.SEO_TEST_URL);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
  const preview = process.env.SEO_TEST_PREVIEW === "true";
  const origin = getSiteUrl(process.env);
  const request = (path, headers = {}) => fetch(new URL(path, base), { redirect: "manual", headers });
  test("HTTP: robots, exact sitemap, redirect and legacy HTML", async () => {
    const robots = await request("/robots.txt");
    assert.equal(robots.status, 200);
    const text = await robots.text();
    assert.match(text, /Allow: \//);
    assert.doesNotMatch(text, /Disallow:/);
    assert.equal(text.includes("Sitemap: " + origin + "/sitemap.xml"), !preview);
    const sitemap = await request("/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get("content-type"), /xml/);
    const xml = await sitemap.text();
    assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">[\s\S]*<\/urlset>/);
    assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), [origin, origin + "/offline-survival"]);
    assert.doesNotMatch(xml, /<lastmod>/);
    const alias = await request("/journal?from=menu");
    assert.equal(alias.status, 308);
    assert.equal(new URL(alias.headers.get("location"), base).href, new URL("/jurnal?from=menu", base).href);
    assert.equal((await request("/preview-landing.html")).status, 404);
    for (const path of ["/Breathing.html", "/PickAndDrop.html", "/SiagaMinang.html"]) {
      const response = await request(path);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("x-robots-tag"), /noindex/);
    }
  });

  test("HTTP: public HTML, production canonical, JSON-LD, OG and Twitter PNGs", async () => {
    for (const route of INDEXABLE_ROUTES) {
      const res = await request(route.path);
      assert.equal(res.status, 200);
      assert.equal(/noindex/.test(res.headers.get("x-robots-tag")), preview);
      const html = await res.text();
      const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
      const canonical = origin + (route.path === "/" ? "" : route.path);
      const title = route.title + (route.path === "/" ? "" : " | PERMATA Nusantara");
      assert.ok(body.includes("<title>" + title + "</title>"), title);
      assert.ok(body.split("</head>")[0].includes('name="description" content="' + route.description + '"'));
      assert.ok(body.includes('rel="canonical" href="' + canonical + '"'));
      assert.ok(body.includes('property="og:url" content="' + canonical + '"'));
      assert.ok(body.includes('name="robots" content="' + (preview ? "noindex, nofollow" : "index, follow") + '"'));
      assert.equal(body.match(/<main\b/g)?.length, 1);
      assert.equal(body.match(/<h1\b/g)?.length, 1);
      assert.doesNotMatch(body, /Memuat PERMATA Nusantara|_vercel\/insights/);
      if (route.path === "/") {
        for (const culture of ["aceh", "kalimantan"]) {
          const page = await request("/", { Cookie: "culture=" + culture });
          const markup = await page.text();
          assert.ok(markup.includes('data-culture="' + culture + '"'));
          const hero = markup.match(/<img[^>]+class="pm-hero-bg[^>]*>/)[0];
          assert.match(hero, /fetchPriority="high"/i);
          const variants = hero.match(/srcset="([^"]+)"/i)[1].split(", ");
          assert.ok(variants.length >= 2);
          for (const variant of variants) {
            const path = variant.split(" ")[0];
            assert.match(path, /^\/_next\/static\/media\/hero-[^/]+\.webp$/);
            const asset = await request(path);
            assert.equal(asset.status, 200, path);
            assert.match(asset.headers.get("content-type"), /image\/webp/);
            await asset.body.cancel();
          }
        }
        for (const id of ["privacy", "terms", "security"]) assert.ok(body.includes('id="' + id + '"'));
        const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
        assert.equal(data["@context"], "https://schema.org");
        assert.deepEqual(data["@graph"].map((item) => item["@type"]), ["Organization", "WebSite", "WebApplication"]);
        assert.ok(data["@graph"].every((item) => item.url === origin));
        assert.equal(data["@graph"][0].logo, origin + "/permata-logo.webp");
      } else {
        for (const topic of ["Gempa Bumi", "Psychological First Aid", "tas siaga", "kontak darurat"]) assert.ok(body.includes(topic));
      }
      for (const match of [/property="og:image" content="([^"]+)"/, /name="twitter:image" content="([^"]+)"/]) {
        const url = new URL(body.match(match)[1]);
        assert.equal(url.origin, origin);
        const suffix = match.source.includes("twitter") ? "/twitter-image" : "/opengraph-image";
        assert.equal(url.href.split("?")[0], canonical + suffix);
        const image = await request(url.pathname + url.search);
        assert.equal(image.status, 200);
        assert.match(image.headers.get("content-type"), /image\/png/);
        const png = Buffer.from(await image.arrayBuffer());
        assert.equal(png.readUInt32BE(16), 1200);
        assert.equal(png.readUInt32BE(20), 630);
      }
    }
  });

  test("HTTP: private pages are noindex and anonymous sensitive reads return 401", async () => {
    for (const { path } of NOINDEX_ROUTES) {
      if (path === "/journal") continue;
      const res = await request(path);
      assert.equal(res.status, 200, path);
      const body = await res.text();
      assert.match(body, /name="robots" content="noindex, nofollow"/, path);
      assert.doesNotMatch(body, /rel="canonical"|application\/ld\+json/, path);
    }
    for (const path of ["/api/dashboard", "/api/journal", "/api/screening", "/api/safety-passport"]) {
      const res = await request(path);
      assert.equal(res.status, 401, path);
      assert.match(res.headers.get("x-robots-tag"), /noindex/);
    }
  });
}
