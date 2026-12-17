// Makes Board Solver work offline, and receives screenshots shared from other apps once it's installed.
// It always asks the internet first, so visitors get a new version as soon as it's live. There is no version number to change here.
// The saved copy is only used when there's no connection, or when it's too slow.
const CACHE='board-solver',SLOW=5000,BASE=new URL('./',self.location).href,SHARED=BASE+'shared-screenshot';
const keyOf=url=>{const u=new URL(url);u.search='';u.hash='';return u.href===BASE+'index.html'?BASE:u.href};
const save=async url=>{const r=await fetch(url);if(r.ok)await(await caches.open(CACHE)).put(keyOf(new URL(url,BASE)),r)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all(['./','app.js','solver.js','scan.js','dict.json'].map(save)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function answer(req){const c=await caches.open(CACHE),key=keyOf(req.url);
 const net=fetch(req).then(async r=>{if(r.ok&&r.type==='basic')await c.put(key,r.clone()).catch(()=>{});return r});net.catch(()=>{});
 const old=await c.match(key);if(!old)return net;
 return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),SLOW))])}
async function shared(req){try{const f=(await req.formData()).get('shot');if(f&&f.size)await(await caches.open(CACHE)).put(SHARED,new Response(f,{headers:{'Content-Type':f.type||'image/png'}}))}catch(e){}
 return Response.redirect(BASE+'?shared',303)}
self.addEventListener('fetch',e=>{const r=e.request;if(!r.url.startsWith(BASE))return;
 if(r.method==='POST'&&r.url===BASE+'share')e.respondWith(shared(r));else if(r.method==='GET')e.respondWith(answer(r))});
