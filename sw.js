// Previously installed copies keep their downloaded course when the device is offline.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const path = new URL(request.url).pathname
  const entry = new URL('index.html', self.registration.scope)
  const home = path === entry.pathname || path === new URL(self.registration.scope).pathname
  event.respondWith((async () => {
    if (home) {
      try {
        const online = await fetch(request, { cache: 'no-store' })
        if (online.ok) return online
      } catch {
        // Use the last downloaded course until the learner has connectivity.
      }
    }
    const cached = await caches.match(home ? entry.href : request, { ignoreSearch: true })
    if (!cached) return fetch(request)
    const range = request.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
    if (!range) return cached
    const blob = await cached.blob()
    const start = Number(range[1])
    const end = range[2] ? Math.min(Number(range[2]),blob.size-1) : blob.size-1
    if (start > end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+blob.size}})
    return new Response(blob.slice(start,end+1),{status:206,headers:{
      'Content-Type':blob.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),
      'Content-Range':'bytes '+start+'-'+end+'/'+blob.size
    }})
  })())
})
