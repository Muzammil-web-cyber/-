importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDKWorker.js');
/* Maktab-e-Sarf Service Worker — Offline Reading + OneSignal Web Push */
const CACHE_VERSION = 'maktab-sarf-v26';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/sarfi-qawanin.pdf',
  '/favicon.svg',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/apple-touch-icon.png',
  '/icon.svg',
];

const NEVER_CACHE_HOSTS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'firebase.googleapis.com',
  'firebaseio.com',
  'firebasestorage.googleapis.com',
  'accounts.google.com',
  'apis.google.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: 'reload' })
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
              return undefined;
            })
            .catch(() => undefined)
        )
      )
    )
  );
  // Activate updated service worker immediately so stale JS/CSS caches are cleared
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith('maktab-sarf-') &&
              key !== SHELL_CACHE &&
              key !== FONT_CACHE &&
              key !== ASSET_CACHE
          )
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never cache Firebase Auth, Firestore, or dynamic API calls
  if (
    NEVER_CACHE_HOSTS.some((h) => url.hostname.endsWith(h)) ||
    url.pathname.startsWith('/__/') ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // 1. Google Fonts stylesheets & font files (CacheFirst for fast offline Urdu/Arabic fonts)
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Ignore other cross-origin requests
  if (url.origin !== self.location.origin) return;

  // 2. SPA Navigation requests: NetworkFirst with cached app shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, { cache: 'no-store' });
          if (response && response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put('/index.html', response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response(
              '<!doctype html><html lang="ur" dir="rtl"><meta charset="utf-8"><title>مکتبِ صرف</title><body style="font-family:serif;text-align:center;padding:3rem;background:#F6F4EE;color:#0F3D34;"><h1>انٹرنیٹ دستیاب نہیں ہے</h1><p>پہلے سے کھولا گیا صفحہ انٹرنیٹ آنے پر دوبارہ لوڈ ہو گا۔</p></body></html>',
              { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
            )
          );
        }
      })()
    );
    return;
  }

  // 3. JS / CSS bundles: NetworkFirst so updates appear immediately while keeping offline fallback
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cached = await cache.match(request);
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 4. Static PDF, images, fonts, manifest (StaleWhileRevalidate for fast load + offline reading)
  if (
    url.pathname.endsWith('.pdf') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.jpeg') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.webmanifest')
  ) {
    event.respondWith(
      caches.open(ASSET_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => undefined);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const netRes = await networkPromise;
        return netRes || Response.error();
      })
    );
  }
});

// OneSignalSDKWorker.js (imported at top) handles OneSignal push & notificationclick events.
// Fallback notificationclick handler only runs for non-OneSignal notifications to avoid duplicate tabs.
self.addEventListener('notificationclick', (event) => {
  const data = event.notification?.data;
  if (data && (data.id || data.custom || data.onesignal || data.launchURL || data.url)) {
    return;
  }

  event.notification.close();

  const targetUrl =
    self.location.hostname === 'maktab-e-sarf.vercel.app'
      ? 'https://maktab-e-sarf.vercel.app/'
      : `${self.location.origin}/`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
