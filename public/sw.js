const CACHE_PREFIX = "business-record-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v4`;
const APP_ROUTES = [
  "",
  "calculator",
  "records",
  "expenses",
  "profile",
  "saved",
  "offline",
];
const BASE_PATH = new URL(self.registration.scope).pathname;
const TRAILING_SLASH =
  new URL(self.location.href).searchParams.get("trailingSlash") === "true";

async function cachePageAndAssets(cache, url, response) {
  const html = await response.clone().text();
  await cache.put(url, response);
  const assetPaths = Array.from(
    html.matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/g),
    (match) => match[1],
  );
  const assetUrls = Array.from(
    new Set(
      assetPaths
        .map((path) => new URL(path, self.location.origin).href)
        .filter((assetUrl) => new URL(assetUrl).origin === self.location.origin),
    ),
  );
  await Promise.all(
    assetUrls.map(async (assetUrl) => {
      try {
        const assetResponse = await fetch(assetUrl);
        if (assetResponse.ok && assetResponse.type === "basic") {
          await cache.put(assetUrl, assetResponse);
        }
      } catch (error) {
        console.error(`Could not cache public app asset: ${assetUrl}`, error);
      }
    }),
  );
}

function routeUrl(route) {
  const suffix = route && TRAILING_SLASH ? `${route}/` : route;
  return new URL(suffix, self.registration.scope).href;
}

function routeForUrl(url) {
  if (!url.pathname.startsWith(BASE_PATH)) return null;
  const relativePath = url.pathname
    .slice(BASE_PATH.length)
    .replace(/^\/+|\/+$/g, "");
  const route = relativePath;
  return APP_ROUTES.includes(route) ? route : null;
}

function isPublicAsset(url) {
  if (!url.pathname.startsWith(BASE_PATH)) return false;
  const relativePath = url.pathname.slice(BASE_PATH.length);
  return (
    relativePath.startsWith("_next/static/") ||
    relativePath.startsWith("icons/") ||
    relativePath === "icon.svg" ||
    relativePath === "manifest.webmanifest"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        APP_ROUTES.map(async (route) => {
          const url = routeUrl(route);
          const response = await fetch(url, { cache: "reload" });
          if (!response.ok || response.type !== "basic") {
            throw new Error(`Could not cache public app route: ${url}`);
          }
          await cachePageAndAssets(cache, url, response);
        }),
      );
      await Promise.all(
        [
          "manifest.webmanifest",
          "icon.svg",
          "icons/business-record-180.png",
          "icons/business-record-192.png",
          "icons/business-record-512.png",
        ].map(async (path) => {
          const url = new URL(path, self.registration.scope).href;
          const response = await fetch(url, { cache: "reload" });
          if (response.ok && response.type === "basic") {
            await cache.put(url, response);
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    const route = routeForUrl(url);
    if (route === null || self.navigator.onLine) return;

    const cacheKey = routeUrl(route);
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedPage = await cache.match(cacheKey);
        if (cachedPage) return cachedPage;
        const offlinePage = await cache.match(routeUrl("offline"));
        if (offlinePage) return offlinePage;
        return Response.error();
      })(),
    );
    return;
  }

  if (!isPublicAsset(url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedAsset = await cache.match(request);
      if (cachedAsset) return cachedAsset;
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    })(),
  );
});
