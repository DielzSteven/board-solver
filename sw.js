// Makes Board Solver work offline, and receives screenshots shared from other apps once it's installed.
// It opens from the copy on the device, so it starts at once. The page then asks it to check for a newer version,
// which replaces all the files together. There is no version number to change here.
const CACHE = 'board-solver',
  FILES = [
    './',
    'app.js',
    'shots.js',
    'solver.js',
    'scan.js',
    'shapes.js',
    'dict.json',
    'manifest.webmanifest',
  ],
  BASE = new URL('./', self.location).href,
  SHARED = BASE + 'shared-screenshot';
const keyOf = url => {
  const u = new URL(url);
  u.search = '';
  u.hash = '';
  return u.href === BASE + 'index.html' ? BASE : u.href;
};
const save = async url => {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw Error(url);
  await (await caches.open(CACHE)).put(keyOf(new URL(url, BASE)), r);
};
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(Promise.all(FILES.map(save)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function answer(req) {
  const old = await (await caches.open(CACHE)).match(keyOf(req.url));
  return old || fetch(req);
}
const same = async (a, b) => {
  if (!a) return false;
  const t = a.headers.get('etag');
  if (t && t === b.headers.get('etag')) return true;
  const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map(v => new Uint8Array(v));
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
async function check() {
  const c = await caches.open(CACHE),
    got = await Promise.all(
      FILES.map(async f => {
        const r = await fetch(f, { cache: 'no-cache' });
        if (!r.ok) throw Error(f);
        return [keyOf(new URL(f, BASE)), r];
      }),
    );
  let diff = false;
  for (const [k, r] of got) if (!(await same(await c.match(k), r.clone()))) diff = true;
  if (diff) {
    for (const [k, r] of got) await c.put(k, r);
    for (const p of await self.clients.matchAll()) p.postMessage('updated');
  }
}
self.addEventListener('message', e => {
  if (e.data === 'check') e.waitUntil(check().catch(() => {}));
});
async function shared(req) {
  try {
    const f = (await req.formData()).get('shot');
    if (f && f.size)
      await (
        await caches.open(CACHE)
      ).put(SHARED, new Response(f, { headers: { 'Content-Type': f.type || 'image/png' } }));
  } catch (e) {}
  return Response.redirect(BASE + '?shared', 303);
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (!r.url.startsWith(BASE)) return;
  if (r.method === 'POST' && r.url === BASE + 'share') e.respondWith(shared(r));
  else if (r.method === 'GET') e.respondWith(answer(r));
});
