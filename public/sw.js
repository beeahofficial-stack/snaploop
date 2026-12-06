const CACHE_VERSION = "v2";
const APP_SHELL_CACHE = `snaploop-app-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `snaploop-static-${CACHE_VERSION}`;
const CACHE_PREFIX = "snaploop-";

const APP_SHELL_URL = "/";
const PRECACHE_URLS = [
  APP_SHELL_URL,
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/screenshots/screenshot-wide.png",
  "/screenshots/screenshot-narrow.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) &&
              key !== APP_SHELL_CACHE &&
              key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(requestUrl) {
  if (requestUrl.origin !== self.location.origin) {
    return requestUrl.hostname === "fonts.googleapis.com" ||
      requestUrl.hostname === "fonts.gstatic.com";
  }

  return /\.(?:js|css|woff2?|ttf|otf|png|jpe?g|gif|webp|avif|svg|ico|webmanifest)(?:$|\?)/i.test(requestUrl.pathname) ||
    requestUrl.pathname.startsWith("/assets/") ||
    requestUrl.pathname.startsWith("/icons/") ||
    requestUrl.pathname.startsWith("/screenshots/") ||
    requestUrl.pathname.startsWith("/fonts/");
}

function isDynamicOrApiRequest(requestUrl) {
  return requestUrl.hostname.endsWith("supabase.co") ||
    requestUrl.pathname.startsWith("/api/") ||
    requestUrl.pathname.startsWith("/functions/") ||
    requestUrl.pathname.startsWith("/rest/v1/") ||
    requestUrl.pathname.startsWith("/auth/v1/") ||
    requestUrl.pathname.startsWith("/storage/v1/") ||
    requestUrl.pathname.startsWith("/realtime/v1/");
}

async function handleNavigation(request) {
  const requestUrl = new URL(request.url);

  try {
    const networkResponse = await fetch(request);

    if (networkResponse.ok && networkResponse.type !== "opaque") {
      const cache = await caches.open(APP_SHELL_CACHE);
      await cache.put(requestUrl.pathname === "/" ? APP_SHELL_URL : requestUrl, networkResponse.clone());
    }

    return networkResponse;
  } catch {
    const routeResponse = await caches.match(requestUrl.pathname + requestUrl.search);
    if (routeResponse) return routeResponse;

    const cachedShell = await caches.match(APP_SHELL_URL);
    if (cachedShell) return cachedShell;

    return Response.error();
  }
}

async function handleStaticAsset(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    eventWaitUntilAndUpdate(request, cache);
    return cachedResponse;
  }

  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    return cachedResponse || Response.error();
  }
}

function eventWaitUntilAndUpdate(request, cache) {
  fetch(request)
    .then((response) => {
      if (response.ok) return cache.put(request, response.clone());
    })
    .catch(() => undefined);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);

  if (isDynamicOrApiRequest(requestUrl)) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (isStaticAsset(requestUrl)) {
    event.respondWith(handleStaticAsset(request));
  }
});
