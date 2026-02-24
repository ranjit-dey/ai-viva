const CACHE_NAME = 'ai-viva-v1'
const STATIC_ASSETS = [
    '/',
    '/static/app.js',
    '/static/style.css',
    '/static/icons/icon.svg',
    '/static/icons/icon-192.png',
    '/static/icons/icon-512.png',
    'https://cdn.tailwindcss.com',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
]

// Install: cache static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_ASSETS).catch((err) => {
                console.warn('[SW] Some assets failed to cache:', err)
            })
        }),
    )
    self.skipWaiting()
})

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
            ),
    )
    self.clients.claim()
})

// Fetch: network-first for API calls, cache-first for static assets
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url)

    // API calls — always go network, don't cache
    if (
        url.pathname.startsWith('/generate-topic') ||
        url.pathname.startsWith('/evaluate') ||
        url.pathname.startsWith('/upload') ||
        url.pathname.startsWith('/hint')
    ) {
        return // fall through to network
    }

    // Static assets — cache first, network fallback
    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached
            return fetch(event.request)
                .then((response) => {
                    if (!response || response.status !== 200 || response.type === 'opaque') {
                        return response
                    }
                    const clone = response.clone()
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone))
                    return response
                })
                .catch(() => {
                    // Offline fallback — return cached homepage
                    if (event.request.destination === 'document') {
                        return caches.match('/')
                    }
                })
        }),
    )
})
