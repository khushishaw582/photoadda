const CACHE = "photoadda-v30";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/tokens.css",
  "./css/base.css",
  "./css/components.css",
  "./js/main.js",
  "./js/router.js",
  "./js/config.js",
  "./js/state.js",
  "./js/services/supabase.js",
  "./js/services/auth.js",
  "./js/services/groups.js",
  "./js/services/storage.js",
  "./js/pages/auth.js",
  "./js/pages/feed.js",
  "./js/pages/my-photos.js",
  "./js/pages/shared.js",
  "./js/pages/find.js",
  "./js/pages/favorites.js",
  "./js/pages/trash.js",
  "./js/pages/storage.js",
  "./js/pages/upload.js",
  "./js/pages/groups.js",
  "./js/pages/create-event.js",
  "./js/pages/group.js",
  "./js/pages/profile.js",
  "./js/utils/dom.js",
  "./js/utils/image.js",
  "./js/utils/invite.js",
  "./js/utils/nav-tooltip.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  self.skipWaiting(); // new worker starts at once, no waiting for tabs to close
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      c.addAll(FILES.map((url) => new Request(url, { cache: "no-store" })))
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()) // take control of open tabs now
  );
});

// network first for same-origin app assets; never intercept Supabase Auth, Storage, or Google OAuth
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has("code") || url.searchParams.has("error")) return;

  e.respondWith(
    fetch(e.request, { cache: "no-store" }).catch(() =>
      e.request.mode === "navigate"
        ? caches.match("./index.html")
        : caches.match(e.request)
    )
  );
});