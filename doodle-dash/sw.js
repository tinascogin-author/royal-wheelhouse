const cacheName = "doodle-dash-shell-v7";
const files = [
  "./", "./index.html", "./display.html?v=prompt-refresh", "./display.html",
  "./style.css?v=prompt-refresh", "./app.js?v=prompt-refresh", "./display.js?v=prompt-refresh",
  "./board.js?v=prompt-refresh", "./die.js?v=prompt-refresh", "./themed-prompts.js?v=prompt-refresh", "./retro-doodle-paper.png",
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
