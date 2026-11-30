'use strict';
/* 서비스 워커: 설치한 웹앱이 빠르게 열리고, 연결이 끊겨도 마지막으로 본 화면이 열리게 한다.
   - 홈페이지 파일과 등록 내용: 항상 새것을 먼저 받고, 안 되면 보관한 것 (수정이 바로 반영된다)
   - 올린 사진, 버전이 정해진 라이브러리, 글꼴: 한 번 받으면 보관한 것을 사용
   - 관리 페이지(admin/)와 GitHub 통신은 건드리지 않는다
   보관 방식을 바꾸면 CACHE 의 번호를 올린다 */
const CACHE = 'metaoffice-v1';
const HOME = new URL('./', self.location).href;
const FIXED_HOSTS = ['cdn.jsdelivr.net','fonts.gstatic.com'];

function plan(url){
  const u = new URL(url);
  if (u.origin === self.location.origin){
    if (!u.href.startsWith(HOME)) return null;
    const rest = u.href.slice(HOME.length);
    if (rest === 'admin' || rest.startsWith('admin/')) return null;
    return rest.startsWith('uploads/') || rest.startsWith('icons/') ? 'kept' : 'fresh';
  }
  if (FIXED_HOSTS.includes(u.hostname)) return 'kept';
  return u.hostname === 'fonts.googleapis.com' ? 'fresh' : null;
}
const good = res => res && res.status === 200 && res.type !== 'opaque';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('metaoffice-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const how = plan(req.url); if (!how) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(req) || (req.mode === 'navigate' ? await cache.match(HOME) : undefined);
    if (how === 'kept' && saved) return saved;
    /* 'fresh' 는 브라우저의 임시 보관본도 새것인지 확인하고 쓴다 */
    const ask = how !== 'fresh' ? fetch(req) : req.mode !== 'navigate' ? fetch(req, { cache:'no-cache' })
      : fetch(req.url, { cache:'no-cache' }).then(res => res.redirected ? fetch(req) : res);
    const network = ask.then(res => {
      if (good(res)) e.waitUntil(cache.put(req.mode === 'navigate' ? HOME : req, res.clone()));
      return res;
    });
    if (!saved) return network;
    /* 연결이 느리면(4초) 보관한 것을 먼저 보여 준다 */
    e.waitUntil(network.catch(() => {}));
    return Promise.race([network.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 4000))]);
  })());
});

self.addEventListener('message', e => {
  const list = e.data && e.data.keep; if (!Array.isArray(list)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(list.map(async url => {
      const how = typeof url === 'string' && plan(url); if (!how) return;
      const key = url === HOME + 'index.html' ? HOME : url;
      if (await cache.match(key)) return;
      try { const res = await fetch(url, { mode:'cors' }); if (good(res)) await cache.put(key, res); } catch (err){}
    }));
  })());
});
