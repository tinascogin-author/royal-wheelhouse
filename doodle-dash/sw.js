const cacheName = "doodle-dash-shell-v3";
const files = [
  "./", "./index.html", "./display.html?v=five-themes", "./display.html",
  "./style.css?v=five-themes", "./app.js?v=five-themes", "./display.js?v=five-themes",
  "./board.js?v=five-themes", "./die.js?v=five-themes", "./themed-prompts.js", "./retro-doodle-paper.png",
  "./vendor/three.module.min.js", "./vendor/three.core.min.js",
  ...["duck", "car", "mushroom", "skate", "cat", "telephone", "pencil", "star"].map(name => "./pieces/" + name + ".png"),
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("doodle-dash-shell-") && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch {
      const cached = await cache.match(request) ?? await cache.match(request, { ignoreSearch: true });
      return cached ?? Response.error();
    }
  })());
});
