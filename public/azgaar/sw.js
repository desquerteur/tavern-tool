// Tavern Tool: upstream's offline service worker is not shipped; this stub removes any registered copy.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => self.registration.unregister());
