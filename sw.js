// 页面本身包含启动所需的代码、样式和点位。其余文件的 URL 含内容指纹，跨版本共用。
const root = self.registration.scope
const page = new URL('index.html', root).href
const storage = caches.open('gta6-map:' + root)

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

async function refresh(cache, previous) {
  const version = await fetch('version.json', {cache:'no-store'})
  if (!version.ok) return
  const hash = await version.json()
  if (previous && previous.headers.get('X-Map-Version') === hash) return
  const response = await fetch(previous ? 'index.html?v=' + hash : './',
    {cache:previous ? 'no-store' : 'force-cache'})
  if (!response.ok) return
  const bytes = await response.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const actual = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('')
  if (actual !== hash) return
  await cache.put(page, new Response(bytes, {headers:{
    'Content-Type':'text/html;charset=utf-8', 'X-Map-Version':hash
  }}))
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(root)) return
  const path = req.url.slice(root.length).split('?')[0]
  if (req.mode === 'navigate' && (!path || path === 'index.html')) {
    const saved = storage.then(cache => cache.match(page)).catch(() => null)
    event.respondWith(saved.then(hit => hit || fetch(req)))
    event.waitUntil(saved.then(async hit => refresh(await storage, hit)).catch(e => console.warn('未能更新地图', e)))
  } else if (/\.[a-f0-9]{16}\.(webp|js|json)$/.test(path)) {
    event.respondWith(asset(req))
  }
})

async function asset(req) {
  const cache = await storage.catch(() => null)
  const saved = await cache?.match(req)
  if (saved) return saved
  const response = await fetch(req)
  if (cache && response.ok) {
    try { await cache.put(req, response.clone()) }
    catch (e) { console.warn('本机未能保存图片或数据', e) }
  }
  return response
}

// 每个页面独立取消，避免后台任务占用前台连接。
const warming = new Map()
async function warm(id, tiles) {
  const controller = new AbortController()
  warming.set(id, controller)
  const {signal} = controller
  try {
    for (const tile of tiles) {
      if (signal.aborted) break
      const url = new URL('assets/map/' + tile, root)
      await asset(new Request(url, {priority:'low', signal}))
    }
  } catch (e) {
    if (!signal.aborted) console.warn('地图预下载中断', e)
  } finally {
    if (warming.get(id) === controller) warming.delete(id)
  }
}

self.addEventListener('message', event => {
  const id = event.source.id
  if (event.data === 'pause' || event.data.tiles) warming.get(id)?.abort()
  if (event.data.tiles) event.waitUntil(warm(id, event.data.tiles))
  if (event.data === 'firstVisit') {
    event.waitUntil(storage.then(cache => refresh(cache, null)).catch(e => console.warn('未能缓存首页', e)))
  }
})
