/* Private Galaxy Chat - service worker (app shell cache + notifications) */

const CACHE = "galaxy-shell-v2";   // bump this number when you change app files

const SHELL = [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "manifest.json",
    "icon-192.png",
    "icon-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => Promise.allSettled(SHELL.map((f) => cache.add(f))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
            )
            .then(() => self.clients.claim())
    );
});

// Stale-while-revalidate for this site's own files only.
// Supabase and CDN requests (other origins) are never cached.
self.addEventListener("fetch", (event) => {
    const req = event.request;

    if (req.method !== "GET") return;

    const url = new URL(req.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE).then(async (cache) => {
            const cached = await cache.match(req, { ignoreSearch: true });

            const network = fetch(req)
                .then((res) => {
                    if (res && res.ok) cache.put(req, res.clone());
                    return res;
                })
                .catch(() => null);

            if (cached) return cached;

            const res = await network;

            if (res) return res;

            // Offline navigation fallback.
            if (req.mode === "navigate") return cache.match("index.html");

            return new Response("", { status: 504 });
        })
    );
});

// Web Push (used once you add the push server; harmless until then).
self.addEventListener("push", (event) => {
    let data = {};

    try { data = event.data ? event.data.json() : {}; } catch (e) {}

    event.waitUntil((async () => {
        const wins = await self.clients.matchAll({
            type: "window",
            includeUncontrolled: true
        });

        if (wins.some((w) => w.visibilityState === "visible")) return;

        await self.registration.showNotification(
            data.title || "🌙 New message",
            {
                body: data.body || "Open the galaxy ✨",
                tag: "galaxy-message",
                renotify: true,
                vibrate: [200, 100, 200],
                icon: "icon-192.png",
                badge: "badge-72.png"
            }
        );
    })());
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    event.waitUntil(
        self.clients
            .matchAll({ type: "window", includeUncontrolled: true })
            .then((list) => {
                const mine = list.find((c) => c.url.startsWith(self.registration.scope));

                if (mine && "focus" in mine) return mine.focus();

                return self.clients.openWindow("./");
            })
    );
});
