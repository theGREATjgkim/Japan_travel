// 여행 앱 오프라인 저장: 인터넷이 되면 항상 최신 화면을, 안 되거나 느리면 저장된 화면을 사용
const CACHE = "japan-travel-v1";
const SHELL = ["./", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("japan-travel-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // 시트·날씨·환율은 그대로 통과

  const key = req.mode === "navigate" ? "./" : req;
  const network = fetch(req).then(async res => {
    if (res.ok) (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  event.respondWith((async () => {
    const saved = await caches.match(key, { ignoreSearch: true });
    if (!saved) return network;
    const slow = new Promise(resolve => setTimeout(() => resolve(saved), 3000));
    return Promise.race([network.catch(() => saved), slow]);
  })());
});
