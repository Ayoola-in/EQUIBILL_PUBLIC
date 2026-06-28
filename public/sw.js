importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  console.log(`EquiBill: Workbox loaded successfully`);

  // Force update clients
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', () => self.clients.claim());

  // Set default cache behavior: Stale-While-Revalidate for same origin requests
  workbox.routing.registerRoute(
    ({url}) => url.origin === self.location.origin && !url.pathname.startsWith('/api/'),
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
    { url: './index.html', revision: '3' },
    { url: './invoice.html', revision: '2' },
    { url: './history.html', revision: '2' },
    { url: './settings.html', revision: '2' },
    { url: './login.html', revision: '1' },
    { url: './signup.html', revision: '1' },
    { url: './analytics.html', revision: '1' },
    { url: './style.css', revision: '3' },
    { url: './manifest.json', revision: '1' },
    { url: './js/storage.js', revision: '2' },
    { url: './js/render.js', revision: '2' },
    { url: './js/nav.js', revision: '1' },
    { url: './js/app.js', revision: '2' },
    { url: './js/invoice.js', revision: '2' },
    { url: './js/history.js', revision: '2' },
    { url: './js/settings.js', revision: '2' },
    { url: './js/auth.js', revision: '1' },
    { url: './js/tour.js', revision: '1' },
    { url: './js/analytics.js', revision: '1' },
    { url: './icons/APP_ICON.png', revision: '1' },
    { url: './icons/icon-152x152.png', revision: '1' },
    { url: './icons/icon-192.png', revision: '1' },
    { url: './icons/icon-512.png', revision: '1' }
  ]);
} else {
  console.error(`EquiBill: Workbox failed to load`);
}