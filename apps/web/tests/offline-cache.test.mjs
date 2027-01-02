import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const origin = "https://permata.example";
const source = readFileSync(
  new URL("../public/sw.js", import.meta.url),
  "utf8",
);
function worker({ offline = false, cacheWriteFails = false, documentHtml } = {}) {
  const listeners = {};
  const entries = new Map();
  const names = new Set([
    "permata-survival-v1",
    "permata-survival-v3",
    "permata-survival-old",
    "another-app-cache",
  ]);
  const onlineBody = "new-version";
  const key = (request) =>
    new URL(typeof request === "string" ? request : request.url, origin).href;
  const cache = {
    match: async (request) => entries.get(key(request))?.clone(),
    put: async (request, response) => {
      if (cacheWriteFails) throw new Error("Quota full");
      entries.set(key(request), response.clone());
    },
  };
  const caches = {
    open: async () => cache,
    keys: async () => [...names],
    delete: async (name) => names.delete(name),
  };
  vm.runInNewContext(source, {
    self: {
      location: { origin },
      addEventListener: (type, cb) => {
        listeners[type] = cb;
      },
      skipWaiting() {},
      clients: { claim: async () => {} },
    },
    caches,
    URL,
    Response,
    fetch: async (url) => {
      if (offline) throw new Error("Offline");
      if (documentHtml && url === "/game-healing") {
        return new Response(documentHtml, { headers: { "content-type": "text/html" } });
      }
      const response = new Response(onlineBody);
      return response;
    },
  });
  return {
    has: (path) => entries.has(key(path)),
    seed(path, body) {
      entries.set(key(path), new Response(body));
    },
    async fetch(path, options = {}) {
      let response;
      listeners.fetch({
        request: {
          url: new URL(path, origin).href,
          method: "GET",
          mode: "cors",
          destination: "",
          ...options,
        },
        respondWith(value) {
          response = value;
        },
      });
      return response ? await response : null;
    },
    async activate() {
      let pending;
      listeners.activate({
        waitUntil(value) {
          pending = value;
        },
      });
      await pending;
      return [...names];
    },
    async install() {
      let pending;
      listeners.install({
        waitUntil(value) {
          pending = value;
        },
      });
      await pending;
    },
    setOffline(value) {
      offline = value;
    },
  };
}

test("current scripts, styles and game HTML replace stale cache while online", async () => {
  for (const path of [
    "/_next/static/chunks/app/page.js",
    "/_next/static/chunks/main-app.js",
    "/_next/static/css/app.css",
    "/Breathing.html",
    "/manifest.webmanifest",
  ]) {
    const sw = worker();
    sw.seed(path, "old-version");
    assert.equal(await (await sw.fetch(path)).text(), "new-version", path);
  }
});
test("a script destination is refreshed even without a .js extension", async () => {
  const sw = worker();
  sw.seed("/_next/static/script", "old-version");
  assert.equal(
    await (
      await sw.fetch("/_next/static/script", { destination: "script" })
    ).text(),
    "new-version",
  );
});
test("offline scripts, styles and game HTML still use saved content", async () => {
  const sw = worker({ offline: true });
  for (const path of [
    "/_next/static/chunks/main-app.js",
    "/tokens.css",
    "/Breathing.html",
  ]) {
    sw.seed(path, "saved-offline");
    assert.equal(await (await sw.fetch(path)).text(), "saved-offline");
  }
  assert.equal((await sw.fetch("/missing.js")).status, 504);
});
test("cached images remain available immediately", async () => {
  const sw = worker();
  sw.seed("/permata.png", "saved-image");
  assert.equal(await (await sw.fetch("/permata.png")).text(), "saved-image");
});
test("both logo themes, favicons and install icons are available offline", async () => {
  const sw = worker();
  await sw.install();
  sw.setOffline(true);
  const manifest = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  const icons = [
    ...manifest.icons,
    { src: "/apple-icon.png", sizes: "180x180" },
    { src: "/icon-light.png", sizes: "64x64" },
    { src: "/icon-dark.png", sizes: "64x64" },
    { src: "/permata.png" },
    { src: "/permata-dark.png" },
  ];
  for (const { src, sizes } of icons) {
    const png = readFileSync(new URL("../public" + src, import.meta.url));
    if (sizes) assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), sizes, src);
    assert.equal((await sw.fetch(src)).status, 200, src);
  }
});
test("failed cache writes do not replace successful network responses", async () => {
  const sw = worker({ cacheWriteFails: true });
  sw.seed("/app.js", "old-version");
  assert.equal(await (await sw.fetch("/app.js")).text(), "new-version");
});
test("API writes and other origins bypass the survival cache", async () => {
  const sw = worker();
  assert.equal(await sw.fetch("/api/games/breathing"), null);
  assert.equal(await sw.fetch("/api/games/roleplay", { method: "POST" }), null);
  assert.equal(await sw.fetch("/app.js", { method: "POST" }), null);
  assert.equal(await sw.fetch("https://external.example/app.js"), null);
});

test("a downloaded roleplay page can be reopened offline", async () => {
  const sw = worker({ offline: true });
  sw.seed("/roleplay", "downloaded-story-page");
  assert.equal(await (await sw.fetch("/roleplay", { mode: "navigate" })).text(), "downloaded-story-page");
});
test("installing the survival bundle also downloads the roleplay character artwork", async () => {
  const sw = worker();
  await sw.install();
  sw.setOffline(true);
  for (const path of ["/roleplay", "/images/roleplay/characters-v2.webp"]) {
    const response = await sw.fetch(path, {
      mode: path === "/roleplay" ? "navigate" : "cors",
    });
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "new-version");
  }
});
test("the survival bundle keeps every Minang scene and sprite available offline", async () => {
  const sw = worker();
  await sw.install();
  sw.setOffline(true);
  for (const asset of ["village", "route", "evacuation", "aira", "items", "terrain", "naya"]) {
    const response = await sw.fetch(`/images/siaga-minang/${asset}-v2.webp`);
    assert.equal(response.status, 200, asset);
    assert.equal(await response.text(), "new-version", asset);
  }
});

test("worker upgrades preserve unrelated caches", async () => {
  const sw = worker();
  assert.deepEqual((await sw.activate()).sort(), [
    "another-app-cache",
    "permata-survival-v3",
  ]);
});

test("precache includes the game route and its own versioned JS/CSS without API data", async () => {
  const sw = worker({
    documentHtml: '<link rel="stylesheet" href="/_next/static/style.css"><script src="/_next/static/game.js?v=2&amp;x=3"></script><link href="/api/journal">',
  });
  await sw.install();
  assert.ok(sw.has("/game-healing"));
  assert.ok(sw.has("/_next/static/game.js?v=2&x=3"));
  assert.ok(sw.has("/_next/static/style.css"));
  assert.equal(sw.has("/api/journal"), false);
});

test("optimized image variants have separate cache keys and private documents are skipped", async () => {
  const sw = worker();
  const path = "/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Fhero.png&w=640&q=75";
  await sw.fetch(path);
  await sw.fetch("/jurnal", { mode: "navigate" });
  await sw.fetch("/?from=private", { mode: "navigate" });
  assert.equal(sw.has("/jurnal"), false);
  assert.equal(sw.has("/?from=private"), false);
  sw.setOffline(true);
  assert.equal((await sw.fetch(path)).status, 200);
  assert.equal((await sw.fetch(path.replace("640", "1280"))).status, 504);
});
