// Сервис-воркер: игра открывается и без сети (кроме онлайн-комнат). Файлы всегда сначала берутся из сети, чтобы обновления хоста доходили сразу.
const V = "filword-v16";
const CORE = ["menu.html", "index.html", "online.html", "fun.js", "shop.js", "boss.js", "stats.js", "save.js", "lobby.js", "profile.js", "cursors.js", "pwa.js", "mobile.js", "mobile.css", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.allSettled(CORE.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname === "/dev.js" || u.pathname.startsWith("/ws") || u.pathname.startsWith("/health") || u.pathname.startsWith("/api")) return;
  e.respondWith(fetch(r).then(res => { if (res.ok && res.type === "basic") { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("menu.html"))));
});
