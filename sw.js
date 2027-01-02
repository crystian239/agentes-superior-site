// v4.40: cache do site igual ao APK (que ja tem tudo no aparelho).
// Desenhos de roupa/movel, dados do hotel e arquivos versionados
// ficam no navegador: abrir de novo e trocar visual nao baixa tudo
// outra vez. Pagina e versao.json sempre conferem na rede primeiro.
const CACHE = 'agentes-superior-v440';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ns => Promise.all(
    ns.filter(n => n !== CACHE).map(n => caches.delete(n))
  )).then(() => self.clients.claim()));
});
function cacheavel(url) {
  return /hotel-desenhos\/roupas\//.test(url.pathname) ||
    /\/hotel\/(dados|desenhos|icones)\//.test(url.pathname) ||
    /-v\d+\.js$/.test(url.pathname) ||
    /\.(css|png|jpg|webp|nitro)$/.test(url.pathname) && url.search.includes('v=');
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!cacheavel(url)) return; // rede normal (pagina, versao, API)
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req);
    if (hit) return hit;
    const resp = await fetch(req);
    if (resp.ok || resp.type === 'opaque') cache.put(req, resp.clone());
    return resp;
  }));
});
