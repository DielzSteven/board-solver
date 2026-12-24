// Reads every screenshot in a folder with the app's reader (scan.js) only, no solving, and writes one line of JSON per screenshot.
// For checking a change to scan.js: run it with the old and the new code, then compare with scan-compare.py.
// node tools/scan-dump.js <app folder> <screenshots folder> <out.jsonl>
// Needs Playwright and Chrome: set PLAYWRIGHT (path to the playwright package) and CHROME (path to chrome) if they aren't in the default places.
const {chromium}=require(process.env.PLAYWRIGHT||'/opt/node22/lib/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [root,dir,outf]=process.argv.slice(2);const files=fs.readdirSync(dir).filter(f=>/\.(jpe?g|png)$/i.test(f)).sort();
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let p=u.startsWith('/__shots/')?path.join(dir,u.slice(9)):path.join(root,u);if(p.endsWith('/'))p+='index.html';
 fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':{'.js':'text/javascript','.html':'text/html','.json':'application/json'}[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'}),pg=await b.newPage();await pg.goto(`http://localhost:${srv.address().port}/`);await pg.waitForTimeout(1000);
 const out=fs.createWriteStream(outf,{flags:'a'});let i=0;const t0=Date.now();
 for(const f of files){const o=await pg.evaluate(async f=>{try{const bl=await (await fetch('/__shots/'+encodeURIComponent(f))).blob();const r=await SCAN.read(new File([bl],f,{type:bl.type}),WBQ);const x=r&&(r.board||r);
   return{ok:!!r,n:x&&x.n,cells:x&&x.cells&&x.cells.join(','),bon:x&&x.bon&&x.bon.join(','),rack:x&&x.rack,scores:JSON.stringify(x&&x.scores||null),vals:JSON.stringify(x&&x.vals||null),rv:JSON.stringify(x&&x.rv||null),ice:JSON.stringify(x&&x.ice||null),hid:x&&x.hid||[]}}catch(e){return{err:String(e)}}},f);
  out.write(JSON.stringify({f,...o})+'\n');if(++i%50===0)console.error(i+'/'+files.length,((Date.now()-t0)/1000).toFixed(0)+'s')}
 out.end();await b.close();srv.close()});
