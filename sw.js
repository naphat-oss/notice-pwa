// ============================================================
// Service Worker: PWA แจ้งเตือนงานด่วน สพป. (V1.0)
// (ขั้นตอนที่ 4: จะมาเชื่อม OneSignalSDKWorker เพิ่มในขั้นต่อไป)
// ============================================================

const CACHE_NAME = 'sppp-notice-pwa-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // ข้อมูลจาก Google Apps Script ให้ดึงใหม่จากเน็ตก่อนเสมอ
  if (req.url.includes('script.google.com') || req.url.includes('script.googleusercontent.com')) {
    event.respondWith(fetch(req));
    return;
  }

  // หน้าเว็บหลักใช้ Network-First เพื่อรับอัปเดตหน้าตาใหม่ได้ทันที (ถ้าเน็ตหลุดค่อยดึงจากแคช)
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});