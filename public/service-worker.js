// Service Worker pour PWA DaloaDelivery
// Mode Network-First avec fallback cache pour l'App Shell
// Important: Ne JAMAIS mettre en cache les requêtes API Supabase (cross-origin)
const CACHE_NAME = 'daloa-delivery-cache-v3';
const urlsToCache = [
  '/',
  '/index.html',
  '/logo.png',
  '/apple-touch-icon.png',
  '/manifest.json',
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/android-chrome-192x192.png',
  '/android-chrome-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Ignorer les requêtes non-GET ou cross-origin (ex: Supabase)
  if (request.method !== 'GET') return;
  try {
    const u = new URL(request.url);
    if (u.origin !== self.location.origin) {
      return;
    }
    // version.json sert à détecter une nouvelle version : toujours aller au réseau, sans cache.
    if (u.pathname === '/version.json') {
      return;
    }
    // Ignorer en mode dev Vite
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.pathname.startsWith('/@vite') || u.pathname.startsWith('/src/')) {
      return;
    }
  } catch {
    return;
  }

  // Strategie Network-First avec secours sur le cache
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        if (request.headers.get('accept')?.includes('text/html')) {
          const rootMatch = await caches.match('/');
          if (rootMatch) return rootMatch;
        }
        return new Response('Network error occurred', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain' },
        });
      })
  );
});

// ========================================
// Web Push Notification & Vibration Handlers pour DaloaDelivery
// ========================================

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = {
      title: '🛵 DaloaDelivery',
      body: event.data.text(),
      icon: '/android-chrome-192x192.png',
      url: '/dashboard',
    };
  }

  const options = {
    body: data.body || 'Une nouvelle course est disponible à Daloa !',
    // L'icône envoyée par le serveur est un fichier de DaloaMarket, absent de ce site.
    icon: '/android-chrome-192x192.png',
    // Silhouette blanche sur fond transparent, seule forme lisible par Android.
    badge: '/notification-badge.png',
    data: { url: data.url || '/dashboard' },
    // Pattern de vibration prolongée spécifique aux livreurs (500ms vibrer, 200ms pause, 500ms vibrer...)
    vibrate: [500, 200, 500, 200, 500],
    tag: data.tag || 'daloadelivery-course-alert',
    renotify: true,
    // L'alerte reste affichée tant que le livreur n'a pas répondu.
    requireInteraction: (data.tag || '').startsWith('delivery-'),
    actions: [
      { action: 'open', title: 'Voir la course' },
      { action: 'dismiss', title: 'Fermer' },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || '🛵 Nouvelle Course Disponible !', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const urlToOpen = event.notification.data?.url || '/dashboard';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          // Page pas encore prise en charge par ce service worker : on ouvre un nouvel onglet.
          return client
            .focus()
            .then(() => client.navigate(urlToOpen))
            .catch(() => self.clients.openWindow(urlToOpen));
        }
      }
      return self.clients.openWindow(urlToOpen);
    })
  );
});
