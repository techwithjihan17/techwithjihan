/* Tech With Jihan — service worker.
   Keeps a copy of the app shell so the site opens from a home-screen icon and
   shows the real page instead of a browser error when the phone is offline.
   Pages and prices are fetched fresh whenever there is a network; the cached
   copy is only the fallback. Bump CACHE when the shell files change. */

var CACHE = "twj-shell-v6";
var SHELL = [
  "/techwithjihan/",
  "/techwithjihan/index.html",
  "/techwithjihan/styles.css",
  "/techwithjihan/script.js",
  "/techwithjihan/catalog.json",
  "/techwithjihan/manifest.webmanifest",
  "/techwithjihan/assets/logo.png",
  "/techwithjihan/assets/icon-192.png",
  "/techwithjihan/assets/icon-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* add each file on its own so one miss cannot fail the whole install */
      return Promise.all(SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: "reload" })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function putInCache(request, response) {
  if (!response || !response.ok || response.type !== "basic") return response;
  var copy = response.clone();
  caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
  return response;
}

/* network first: fresh when online, cached copy when not */
function networkFirst(request, fallbackUrl) {
  return fetch(request).then(function (response) {
    putInCache(request, response);
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (fallbackUrl) return caches.match(fallbackUrl, { ignoreSearch: true });
      return new Response("Offline", { status: 503, statusText: "Offline" });
    });
  }).then(function (r) {
    return r || new Response("Offline", { status: 503, statusText: "Offline" });
  });
}

/* cache first, refresh in the background: for photos and other static files */
function staleWhileRevalidate(request) {
  return caches.match(request, { ignoreSearch: true }).then(function (hit) {
    var network = fetch(request).then(function (response) {
      putInCache(request, response);
      return response;
    }).catch(function () { return null; });
    return hit || network.then(function (r) {
      return r || new Response("", { status: 504, statusText: "Offline" });
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/techwithjihan/") !== 0) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/techwithjihan/index.html"));
    return;
  }

  /* the catalogue carries prices and stock, so never serve it stale */
  if (url.pathname === "/techwithjihan/catalog.json") {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});

