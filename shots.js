// Brings up the newest screenshot by itself. You choose your Screenshots folder once; after that the app looks there, on your device, each time it's opened.
// Computers only (Chrome or Edge). On Android, Chrome stops responding when a page lists a folder with many files (crbug.com/376097630),
// so there the app never touches the folder, and forgets one that was chosen in version 0.5
const SHOTS=(()=>{
 const $=id=>document.getElementById(id),PIC=/\.(jpe?g|png|webp)$/i,get=k=>{try{return JSON.parse(localStorage.getItem('board-solver-shots')||'{}')[k]}catch(e){}},set=(k,v)=>{try{const o=JSON.parse(localStorage.getItem('board-solver-shots')||'{}');o[k]=v;localStorage.setItem('board-solver-shots',JSON.stringify(o))}catch(e){}};
 // the folder is remembered in the browser's own database: it's the only place that can hold one
 const db=(mode,f)=>new Promise((ok,no)=>{const o=indexedDB.open('board-solver',1);o.onupgradeneeded=()=>o.result.createObjectStore('keep');o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction('keep',mode),r=f(t.objectStore('keep'));t.oncomplete=()=>{ok(r.result);o.result.close()};t.onerror=()=>no(t.error)}});
 let dir=null,solve=null,list=[],shown=[],urls=[],ready=null,denied=false,busy=0;
 // newest first. Screenshot names carry the date and time, so only a few files need opening
 const when=n=>{const m=n.match(/20\d\d[-_.]?\d\d[-_.]?\d\d[-_ .T]*(?:at)?[-_ .]*\d\d[-_.]?\d\d[-_.]?\d\d/);return m?m[0].replace(/\D/g,''):''};
 async function newest(want){const names=[];for await(const h of dir.values())if(h.kind==='file'&&PIC.test(h.name)&&h.name[0]!=='.')names.push(h);
  const dated=names.filter(h=>when(h.name)).sort((a,b)=>when(b.name)<when(a.name)?-1:1),rest=names.filter(h=>!when(h.name)).sort((a,b)=>b.name.localeCompare(a.name,undefined,{numeric:true}));
  const out=[];for(const h of[...dated.slice(0,want),...rest.slice(0,Math.max(want,60))])try{const f=await h.getFile();if(f.size)out.push(f)}catch(e){}
  return out.sort((a,b)=>b.lastModified-a.lastModified).slice(0,want)}
 const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'Taken just now':m<60?`Taken ${m} minute${m>1?'s':''} ago`:m<1440?`Taken ${Math.round(m/60)} hour${m<90?'':'s'} ago`:`Taken ${new Date(t).toLocaleDateString()}`};
 const free=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]},url=f=>{const u=URL.createObjectURL(f);urls.push(u);return u};
 const view=v=>{for(const x of['sone','smany','sask'])$(x).hidden=x!==v};
 const open=()=>{const d=$('shots');if(!d.open)d.showModal()},close=()=>{if($('shots').open)$('shots').close()};
 const use=(f,r)=>{set('seen',f.name);close();solve(f,r)};
 function one(f){list=[f];set('seen',f.name);$('simg').src=url(f);$('sago').textContent=ago(f.lastModified);ready=SCAN.read(f,SHOTS.Q);ready.catch(()=>{});view('sone');open();$('suse').focus()} // starts reading while you look, so the answer is there sooner
 async function many(n){view('smany');open();$('sgrid').textContent='Looking for your screenshots…';$('smore').hidden=true;try{shown=await newest(n)}catch(e){return lost(e)}
  $('sgrid').textContent=shown.length?'':'There are no pictures in that folder.';shown.forEach((f,i)=>{const b=document.createElement('button'),m=document.createElement('img');m.loading='lazy';m.decoding='async';m.alt=`Screenshot ${i+1}. ${ago(f.lastModified)}`;m.src=url(f);b.append(m);b.onclick=()=>use(f);$('sgrid').append(b)});$('smore').hidden=shown.length<n}
 const lost=e=>{close();if(e&&e.name==='NotFoundError'){dir=null;db('readwrite',s=>s.delete('dir')).catch(()=>{});draw();$('scst').textContent='Your Screenshots folder has moved. Choose it again.'}else $('scst').textContent='Your phone didn\'t let the app open that folder. Choose a screenshot instead.'};
 const allowed=async ask=>{const o={mode:'read'};let p=await dir.queryPermission(o);if(p!=='granted'&&ask)p=await dir.requestPermission(o);return p==='granted'};
 // asked: you tapped the button. Otherwise the app was just opened, so it only speaks up for a screenshot it hasn't shown you yet
 async function look(asked){if(!dir||(busy&&!asked))return;const my=++busy;
  try{if(!await allowed(asked)){if(asked)$('scst').textContent='Without your OK, the app can\'t see that folder. You can still choose a screenshot.';else if(!denied){denied=true;view('sask');open()}return}
   // a screenshot can take a few seconds to be saved, so look again a couple of times
   for(const wait of asked?[0]:[0,1200,3000]){if(wait)await new Promise(r=>setTimeout(r,wait));if(my!==busy||document.hidden||$('shots').open&&!asked)return;
    const[f]=await newest(1);if(!f){if(asked)$('scst').textContent='There are no pictures in that folder yet.';continue}
    if(asked||f.name!==get('seen')&&Date.now()-f.lastModified<36e5){if(!asked&&get('auto'))use(f);else one(f);return}}
  }catch(e){if(asked||e&&e.name==='NotFoundError')lost(e)}finally{if(my===busy)busy=0}}
 async function pick(){let d;try{d=await showDirectoryPicker({id:'shots',startIn:'pictures',mode:'read'})}catch(e){if(e.name!=='AbortError')$('scst').textContent='Chrome doesn\'t allow that folder. Choose the one called Screenshots.';return}
  // Pictures or DCIM chosen instead: go into the Screenshots folder inside it
  try{let pics=0;const subs=[];for await(const h of d.values()){if(h.kind==='directory'&&/^screen ?shots?$/i.test(h.name))subs.push(h);else if(PIC.test(h.name))pics++}if(subs.length)d=subs[0];else if(!pics){$('scst').textContent=`There are no pictures in ${d.name}. Your Screenshots folder is usually inside Pictures or DCIM.`;return}}catch(e){return lost(e)}
  dir=d;set('seen','');await db('readwrite',s=>s.put(d,'dir')).catch(()=>{});draw();look(true)}
 const draw=()=>{$('latest').hidden=!dir;$('folder').hidden=!!dir;$('drop').classList.toggle('second',!!dir);if(dir)$('paste').hidden=true};
 return{Q:null,seenNow:async()=>{try{if(dir&&await allowed(false)){const[f]=await newest(1);if(f)set('seen',f.name)}}catch(e){}},
  async start(o){if(typeof showDirectoryPicker!=='function')return;if(/Android/.test(navigator.userAgent)){if(localStorage.getItem('board-solver-shots')){localStorage.removeItem('board-solver-shots');db('readwrite',s=>s.delete('dir')).catch(()=>{})}return}solve=o.solve;SHOTS.Q=o.q;try{dir=await db('readonly',s=>s.get('dir'))||null}catch(e){}draw();
   $('pickdir').onclick=pick;$('latest').onclick=()=>look(true);$('suse').onclick=$('simgb').onclick=()=>use(list[0],ready);$('sother').onclick=()=>many(12);$('smore').onclick=()=>many(shown.length+18);$('schange').onclick=()=>{close();pick()};
   $('sok').onclick=()=>{close();look(true)};$('shots').onclose=()=>{free();$('simg').removeAttribute('src');$('sgrid').textContent=''};document.querySelectorAll('#shots [data-x]').forEach(b=>b.onclick=close);
   $('sauto').checked=!!get('auto');$('sauto').onchange=()=>set('auto',$('sauto').checked);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)look(false)});if(o.shared)await SHOTS.seenNow();else look(false)}}})();
