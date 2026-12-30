// 여행 앱 오프라인 저장: 저장된 화면을 바로 열고, 새 버전 확인은 앱 화면(checkForUpdate)이 맡음
const CACHE = "japan-travel-v2";
const EXTRA = ["./manifest.webmanifest", "./apple-touch-icon.png", "./icon-512.png"];
const fresh = u => new Request(u, { cache: "no-cache" });

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.add(fresh("./")); // 앱 화면은 반드시 저장
    await Promise.all(EXTRA.map(u => c.add(fresh(u)).catch(() => {}))); // 아이콘은 실패해도 진행
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("japan-travel-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // 시트·날씨·환율은 그대로 통과
  if (req.cache === "no-store" || url.pathname.endsWith("/sw.js")) return; // 새 버전 확인은 항상 인터넷에서

  if (req.mode === "navigate") {
    event.respondWith((async () => (await (await caches.open(CACHE)).match("./")) || fetch(req))());
    return;
  }
  event.respondWith((async () => (await caches.match(req, { ignoreSearch: true })) || fetch(req))());
});
