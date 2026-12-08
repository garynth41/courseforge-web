const ROOT = new URL('./', self.location.href);
const PREFIX = `courseforge-shell-${ROOT.pathname}-`;
const CACHE = PREFIX + 'v3';
const SHELL = ['./','./index.html','./styles.css','./themes.css','./theme.js','./app.mjs','./help.mjs','./runtime.mjs','./config.js','./icon.svg'].map(path => new URL(path, ROOT).href);
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))); self.clients.claim(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Cache only this installation's interface. API data and auth are never cached.
  if (event.request.method !== 'GET' || url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname) || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' ? caches.match(ROOT.href) : Response.error())));
});
