importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  console.log(`EquiBill: Workbox loaded successfully`);

  // Force update clients
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', () => self.clients.claim());

  // Set default cache behavior: Stale-While-Revalidate for same origin requests
  workbox.routing.registerRoute(
    ({url}) => url.origin === self.location.origin,
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: 'equibill-v3-dynamic',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 100,
          maxAgeSeconds: 30 * 24 * 60 * 60, // 30 Days
        })
      ]
    })
  );

  // Cache images with a Cache First strategy
  workbox.routing.registerRoute(
    ({request}) => request.destination === 'image',
    new workbox.strategies.CacheFirst({
      cacheName: 'equibill-v3-images',
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 50,
          maxAgeSeconds: 60 * 24 * 60 * 60, // 60 Days
        })
      ]
    })
  );

  // Precache essential assets
  workbox.precaching.precacheAndRoute([
    { url: './index.html', revision: '2' },
    { url: './invoice.html', revision: '1' },
    { url: './history.html', revision: '1' },
    { url: './settings.html', revision: '1' },
    { url: './style.css', revision: '2' },
    { url: './manifest.json', revision: '1' },
    { url: './js/storage.js', revision: '1' },
    { url: './js/render.js', revision: '1' },
    { url: './js/nav.js', revision: '1' },
    { url: './js/app.js', revision: '2' },
    { url: './js/invoice.js', revision: '1' },
    { url: './js/history.js', revision: '1' },
    { url: './js/settings.js', revision: '1' },
    { url: './icons/APP_ICON.png', revision: '1' },
    { url: './icons/icon-152x152.png', revision: '1' },
    { url: './icons/icon-192.png', revision: '1' },
    { url: './icons/icon-512.png', revision: '1' }
  ]);
} else {
  console.error(`EquiBill: Workbox failed to load`);
}