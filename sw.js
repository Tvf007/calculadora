// Guarda o app no aparelho para abrir sem internet. Com internet, busca sempre a versão nova.
const CACHE = 'calculadora-preco-v1';
const FILES = ['./', 'abrir.css', 'abrir.js', 'app.bin', 'manifest.webmanifest', 'sucesso.mp3', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('calculadora-preco-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function fresh(req) {
  const c = await caches.open(CACHE), saved = () => c.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true });
  const net = fetch(req).then(r => { if (r.status === 200) c.put(req.mode === 'navigate' ? './' : req, r.clone()); return r; });
  net.catch(() => {});
  const slow = new Promise(r => setTimeout(r, 3000)).then(saved).then(r => r || net);
  return Promise.race([net, slow]).catch(async () => (await saved()) || Response.error());
}
async function font(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  if (FONTS.includes(u.hostname)) e.respondWith(font(e.request));
  else if (u.origin === location.origin) e.respondWith(fresh(e.request));
});
