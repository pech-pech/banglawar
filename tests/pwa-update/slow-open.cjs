// How long a game takes to open on a slow phone line: first open, second open, open after an update, again, offline (L-LOAD-1).
//   NODE_PATH=$(npm root -g) node tests/pwa-update/slow-open.cjs <game> [KB/s] [ms]     V=1 lists every request
// Needs window.__test.ready (promise) in the game. Good: the second open downloads 0 KB. Seconds include a drawing test computer without graphics chip.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),z=require('zlib'),cr=require('crypto'),os=require('os');
const T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.json':'application/json','.webmanifest':'application/json'};
const [,,game,kbs='60',lat='250']=process.argv; // game, KB/s shared, ms per request
if(!game){console.error('usage: node tests/pwa-update/slow-open.cjs <game> [KB/s] [ms]');process.exit(2)}
const seq='A,A,B,B,offline',repo=path.join(__dirname,'..','..'),tmp=fs.mkdtempSync(os.tmpdir()+'/slow-');
for(const v of ['A','B']){const d=path.join(tmp,v,'banglawar');fs.mkdirSync(d,{recursive:true});for(const f of [game,'_shared'])fs.cpSync(path.join(repo,'pages',f),path.join(d,f),{recursive:true});require('child_process').execFileSync('python3',[path.join(repo,'tools/stamp_build.py'),d,'--salt',v,'--only',game])}
let root,bytes=0,reqs=[],free=0;const sleep=t=>new Promise(r=>setTimeout(r,t));
(async()=>{const s=http.createServer(async(r,o)=>{let p=path.join(root,r.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';await sleep(+lat);let d;try{d=fs.readFileSync(p)}catch{o.writeHead(404);return o.end()}
 const tag='"'+cr.createHash('md5').update(d).digest('hex')+'"',h={etag:tag,'cache-control':'max-age=600','content-type':T[path.extname(p)]||'text/plain'};
 if(r.headers['if-none-match']===tag){reqs.push('304 '+r.url);o.writeHead(304,h);return o.end()}
 const g=z.gzipSync(d);reqs.push('200 '+r.url);bytes+=g.length;o.writeHead(200,{...h,'content-encoding':'gzip'});
 for(let i=0;i<g.length;i+=8192){const c=g.subarray(i,i+8192),now=Date.now();free=Math.max(free,now)+c.length/1024/kbs*1000;await sleep(free-now);if(o.destroyed)return;o.write(c)}o.end()}).listen(0);
const url=`http://localhost:${s.address().port}/banglawar/${game}/?tier=2`;
const x=await chromium.launchPersistentContext(fs.mkdtempSync(os.tmpdir()+'/n-'),{viewport:{width:475,height:638},args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const step of seq.split(',')){const off=step==='offline';if(!off)root=path.join(tmp,step);else await x.setOffline(true);bytes=0;reqs=[];const pg=await x.newPage();let navs=0;pg.on('framenavigated',()=>navs++);pg.on('pageerror',e=>console.log('  ERR',e.message));
 const t=Date.now();await pg.goto(url,{timeout:120000,waitUntil:'commit'});const want=async f=>{for(;;){try{if(await pg.evaluate(f))return Date.now()-t}catch{}if(Date.now()-t>120000)return -1;await sleep(50)}};
 const code=await want('!!window.__test'),ready=await want('!!window.__test&&__test.ready.then(()=>true)');const b1=await pg.evaluate('PGS_BUILD');await sleep(off?1000:16000);
 const fin=await want('!!window.__test&&__test.ready.then(()=>true)');const st=await pg.evaluate('JSON.stringify(__test.ctx.stats.load||{})'),b2=await pg.evaluate('PGS_BUILD');
 console.log(step.padEnd(8),'code',code,'menu',ready,'| build',b1,'->',b2,'navs',navs,'toast',await pg.evaluate("!!document.getElementById('pgs-update-toast')"),'| 200s',reqs.filter(r=>r[0]=='2').length,'304s',reqs.filter(r=>r[0]=='3').length,'KB',Math.round(bytes/1024),st.slice(0,60));
 if(process.env.V)console.log(reqs.join('\n'));await pg.close();}
await x.close();s.closeAllConnections();s.close()})().catch(e=>{console.error(e);process.exit(1)});
