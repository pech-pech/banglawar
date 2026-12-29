// What the new worlds weigh, next to Sky Meadows (owner: maker TESTS). Unpacked src/ is served.
//   flock /tmp/gl.lock env NODE_PATH=$(npm root -g) timeout 170 node tests/worlds-weight.cjs
//   WORLD=frost   (or a list; sky is always measured too, for comparison)   TIER=2   (default "2,0")
// Numbers per spot: the Hunt aim view, everything drawn including shadow passes. Software drawing: frame ms only compare with each other.
// PASS/FAIL at tier 2: 420K triangles, 95 calls, land (terrain + flora + water + air) 190K. Exit 1 on any FAIL.
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execSync } = require('child_process');

let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const INDEX = path.join(GAME, 'index.html');
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (file === INDEX) data = String(data).replace('dist/main.js', 'src/main.js');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const WORLDS = [...new Set(['sky', ...(process.env.WORLD && process.env.WORLD !== 'all' ? process.env.WORLD : 'redrock,ember,frost').split(',')])];
const TIERS = (process.env.TIER || '2,0').split(',').map(Number);
const LIMIT = { tris: 420000, calls: 95, land: 190000 };
const T0 = Date.now(), DEADLINE = +process.env.DEADLINE || 158000;

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], build = [], notes = []; let over = false;
  let fails = 0, todo = [];
  for (const tier of TIERS) for (const w of WORLDS) todo.push([w, tier]);
  const report = () => {
    const pad = (v, n) => String(v).padStart(n), K = (v) => (v / 1000).toFixed(0) + 'K';
    const sky = (tier, spot) => rows.find((r) => r.w === 'sky' && r.tier === tier && r.spot === Math.min(spot, 1));
    console.log('\nworld    tier spot  calls (sky)  triangles (sky)  land tris   step ms (sky)  draw ms (sky) frames  verdict');
    for (const r of rows) {
      const s = sky(r.tier, r.spot) || {}, over = [];
      if (r.tier === 2 && r.w !== 'sky') { if (r.tris > LIMIT.tris) over.push('triangles'); if (r.calls > LIMIT.calls) over.push('calls'); if (r.land > LIMIT.land) over.push('land'); }
      if (over.length) fails++;
      console.log(`${r.w.padEnd(8)} ${pad(r.tier, 4)} ${pad(r.spot, 4)} ${pad(r.calls, 6)} (${pad(s.calls ?? '-', 3)}) ${pad(K(r.tris), 10)} (${pad(s.tris ? K(s.tris) : '-', 4)}) ${pad(K(r.land), 10)} ${pad(r.cpu.toFixed(1), 9)} (${pad(s.cpu?.toFixed(1) ?? '-', 4)}) ${pad(r.draw.toFixed(0), 9)} (${pad(s.draw?.toFixed(0) ?? '-', 4)}) ${pad(r.n, 4)}    ${r.w === 'sky' || r.tier !== 2 ? 'info' : over.length ? 'FAIL ' + over.join(', ') : 'PASS'}`);
    }
    console.log('\nbuild ms on the main thread (?nobake):\nworld    tier  terrain  flora  water    air  land sum (sky)  all modules  verdict');
    for (const b of build) {
      const s = build.find((q) => q.w === 'sky' && q.tier === b.tier);
      const slow = b.w !== 'sky' && s && b.land > s.land * 1.15; // 15%: the machine is shared // admin default
      if (slow) fails++;
      console.log(`${b.w.padEnd(8)} ${pad(b.tier, 4)} ${pad(b.t.terrain ?? '-', 8)} ${pad(b.t.flora ?? '-', 6)} ${pad(b.t.water ?? '-', 6)} ${pad(b.t.air ?? '-', 6)} ${pad(b.land, 9)} (${pad(s?.land ?? '-', 5)}) ${pad(b.all, 10)}    ${b.w === 'sky' ? 'info' : slow ? 'FAIL slower than the old isles' : 'PASS'}`);
    }
    for (const n of notes) console.log('note: ' + n);
    console.log(`\n${fails || notes.length ? 'FAIL' : 'PASS'} (${fails} over budget, ${((Date.now() - T0) / 1000).toFixed(0)} s)`);
  };
  const bye = async (code) => { over = true; report(); await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); server.close(); process.exit(code ?? (fails || notes.length ? 1 : 0)); };
  const guard = setTimeout(() => { notes.push('out of time; not measured: ' + todo.map((q) => q.join(' tier ')).join(', ') + ' (run again with WORLD= / TIER=)'); bye(1); }, DEADLINE);

  for (const [w, tier] of [...todo]) {
    const context = await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await context.newPage(); page.setDefaultTimeout(60000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    try {
      await page.goto(`${base}?world=${w}&tier=${tier}&seed=1&nobake&still`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__test, null, { timeout: 30000 });
      const info = await page.evaluate(async () => {
        await window.__test.ready; const c = window.__test.ctx;
        const { WORLD_ID } = await import(new URL('src/worlds/pick.js', location.href).href), L = await import(new URL('src/layout.js', location.href).href);
        await window.__test.goto('aim');
        return { id: WORLD_ID, spots: L.ISLANDS.length, t: { ...window.__test.timing }, failed: window.__test.failed, tier: c.tier };
      });
      if (info.id !== w) throw new Error('got world ' + info.id);
      if (info.failed.length) notes.push(`${w} tier ${tier}: modules failed: ${info.failed}`);
      const t = info.t; build.push({ w, tier, t, land: (t.terrain || 0) + (t.flora || 0) + (t.water || 0) + (t.air || 0), all: Object.values(t).reduce((a, b) => a + b, 0) });
      for (let spot = 0; spot < info.spots; spot++) {
        const r = await page.evaluate(async (spot) => {
          const c = window.__test.ctx, gl = c.renderer.getContext(), px = new Uint8Array(4);
          c.api.play.setStation(spot);
          if (c.station !== spot) return { why: `setStation(${spot}) left the archer at spot ${c.station}` };
          const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
          c.step(30, false);
          const cpu = []; for (let i = 0; i < 20; i++) { const t = performance.now(); c.step(1, false); cpu.push(performance.now() - t); }
          c.step(1); // first picture from here: shaders and buffers, not counted
          const draw = []; const t0 = performance.now();
          while (draw.length < 20 && (draw.length < 3 || performance.now() - t0 < 2000)) { const t = performance.now(); c.step(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); draw.push(performance.now() - t); }
          const calls = c.stats.calls, tris = c.stats.tris;
          const groups = ['terrain', 'flora', 'water', 'air'].flatMap((k) => c.owned[k] || []).filter((o) => o.visible);
          for (const o of groups) o.visible = false;
          c.step(0); const rest = c.stats.tris;
          for (const o of groups) o.visible = true;
          return { calls, tris, land: tris - rest, cpu: med(cpu), draw: med(draw), n: draw.length };
        }, spot);
        if (r.why) notes.push(`${w} tier ${tier}: ${r.why}`); else rows.push({ w, tier, spot, ...r });
      }
    } catch (e) { if (over) return; notes.push(`${w} tier ${tier}: ${String(e.message || e).split('\n')[0]}`); }
    if (errs.length) notes.push(`${w} tier ${tier}: page errors: ${[...new Set(errs)].slice(0, 3).join(' | ')}`);
    if (over) return;
    await context.close().catch(() => {});
    todo = todo.slice(1);
  }
  clearTimeout(guard);
  await bye();
})().catch((e) => { console.error(String(e.message || e).split('\n')[0]); process.exit(2); });
