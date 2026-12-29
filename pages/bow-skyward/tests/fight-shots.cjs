// Skyward fight and sky grab picture strips (owner: TEST): 12 frames per strip, the game at 475x638, sheet of 4 x 3.
//   flock /tmp/gl.lock timeout 600 node tests/fight-shots.cjs <out folder> [--only rex-horn,grab] [--src]
//   Strips: fight-<pair>.png for rex-spino, rex-horn, plate-raptor, runner-raptor, horn-raptor, and grab.png (the whole grab, with the camera).
//   The pairs are seen by a fixed side camera that frames both; grab.png is what the player sees. A part that is missing fails its strip (exit 1).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const argv = process.argv.slice(2);
let SRC = !!process.env.SRC, ONLY = null, OUT = null;
for (let i = 0; i < argv.length; i++) { if (argv[i] === '--src') SRC = true; else if (argv[i] === '--only') ONLY = argv[++i].split(','); else if (!argv[i].startsWith('--')) OUT = argv[i]; }
if (!OUT) { console.error('usage: node tests/fight-shots.cjs <out folder> [--only rex-horn,grab] [--src]'); process.exit(2); }
OUT = path.resolve(OUT);

const GAME = path.resolve(__dirname, '..'), PAGES = path.resolve(GAME, '..'), INDEX = path.join(GAME, 'index.html');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (SRC && file === INDEX) data = String(data).replace('dist/main.js', 'src/main.js');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

const PAIRS = [['rex', 'spino'], ['rex', 'horn'], ['plate', 'raptor'], ['runner', 'raptor'], ['horn', 'raptor']];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let failed = 0; const errors = [];
  try {
    const page = await (await browser.newContext({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1, serviceWorkers: 'block' })).newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html?tier=2&seed=1&bake`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    await page.evaluate(async () => {
      await window.__test.ready;
      await Promise.race([window.__test.fight.ready(), new Promise((_, no) => setTimeout(() => no(new Error('the fight code did not load')), 60000))]);
      const c = window.__test.ctx, log = window.__log = [];
      for (const n of ['fightstart', 'fightclash', 'fightend', 'grabstart', 'grab', 'fling', 'grabend']) c.bus.on(n, () => log.push(n));
      window.__setup = async () => {
        c.config.reset(); c.config.set('kindsPerVisit', 8); c.config.set('dinoFun', 0); c.config.set('fightRange', 0);
        c.api.fight.reset(); await window.__test.seed(c.seed); await window.__test.goto('aim'); c.api.fight.reset(); log.length = 0;
      };
      window.__pair = (ka, kb) => { const h = c.api.dinos.fightHost, all = h.fighters().slice(); for (const a of all.filter((f) => f.kind === ka)) for (const b of all.filter((f) => f.kind === kb)) if (a.free() && b.free() && h.may(a, b)) return [a.who, b.who]; return null; };
      // One sheet of 4 x 3 game frames. step(frames) plays on; side() = draw with a camera of our own.
      let sheet, g, n;
      window.__sheet = () => { sheet = document.createElement('canvas'); sheet.width = 475 * 4; sheet.height = 638 * 3; g = sheet.getContext('2d'); n = 0; };
      window.__step = (k) => { for (let i = 0; i < k; i++) c.step(1, false); };
      window.__snap = (label, view) => {
        const cam = c.camera, r = c.renderer;
        if (view) { // the game's own picture passes, only the camera is ours (and put back)
          const p = cam.position.clone(), q = cam.quaternion.clone(), fov = cam.fov, T = view.a.pos, mx = (view.a.pos.x + view.b.pos.x) / 2, mz = (view.a.pos.z + view.b.pos.z) / 2, my = (view.a.pos.y + view.b.pos.y) / 2 + view.h * 0.4;
          cam.position.set(mx + view.dx * view.d, my + view.d * 0.14, mz + view.dz * view.d); cam.lookAt(mx, my, mz); cam.fov = 42; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          r.info.reset(); (c.api.post ? c.api.post.render(1 / 60) : r.render(c.scene, cam));
          g.drawImage(r.domElement, (n % 4) * 475, Math.floor(n / 4) * 638);
          cam.position.copy(p); cam.quaternion.copy(q); cam.fov = fov; cam.updateProjectionMatrix();
        } else { c.step(1, true); g.drawImage(r.domElement, (n % 4) * 475, Math.floor(n / 4) * 638); }
        const x = (n % 4) * 475, y = Math.floor(n / 4) * 638; g.fillStyle = '#000b'; g.fillRect(x, y, 475, 22); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(label, x + 6, y + 15); g.strokeStyle = '#000'; g.strokeRect(x, y, 475, 638); n++;
      };
      window.__png = () => sheet.toDataURL('image/png');
    });
    const save = async (name) => fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from((await page.evaluate(() => window.__png())).split(',')[1], 'base64'));
    const strip = async (name, fn) => {
      if (ONLY && !ONLY.includes(name.replace('fight-', ''))) return;
      try { await fn(); await save(name); console.log('ok   ' + path.join(OUT, name + '.png')); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e.message || e).split('\n')[0]}`); }
    };
    for (const [ka, kb] of PAIRS) await strip(`fight-${ka}-${kb}`, () => page.evaluate(async ([ka, kb]) => {
      const c = window.__test.ctx; await window.__setup(); c.config.set('grabOn', 0);
      const p = window.__pair(ka, kb); if (!p) throw new Error('no such pair allowed on this landing');
      const h = c.api.dinos.fightHost, A = h.fighters().find((f) => f.who === p[0]), B = h.fighters().find((f) => f.who === p[1]);
      c.api.fight.start(p[0], p[1]); window.__step(2);
      if (!window.__log.includes('fightstart')) throw new Error('the fight did not start');
      // side on to the line between them, from the archer's side of it; fixed for the whole strip
      const lx = B.pos.x - A.pos.x, lz = B.pos.z - A.pos.z, l = Math.hypot(lx, lz) || 1, s = c.camera.position; let dx = -lz / l, dz = lx / l; if (dx * (s.x - A.pos.x) + dz * (s.z - A.pos.z) < 0) { dx = -dx; dz = -dz; }
      const size = Math.max(A.len + B.len, 6), view = { a: A, b: B, dx, dz, h: Math.max(A.height, B.height), d: size * 1.55 };
      window.__sheet(); // notice and circle: 3 frames, the clash (2.4 s from 2.6 s): 6, the end: 3
      const at = [0.3, 1.2, 2.1, 2.75, 3.15, 3.55, 3.95, 4.35, 4.75, 5.3, 5.8, 6.8]; let f = 2;
      for (const t of at) { const to = Math.round(t * 60); if (to > f) { window.__step(to - f); f = to; } window.__snap(`${p[0]} v ${p[1]}  ${t.toFixed(2)} s  ${c.api.fight.list[0]?.beat ?? 'over'}`, view); }
      if (!window.__log.includes('fightend')) throw new Error('no fightend after 6.8 s');
    }, [ka, kb]));
    await strip('grab', () => page.evaluate(async () => {
      const c = window.__test.ctx; await window.__setup();
      const p = window.__pair('rex', 'horn') || window.__pair('plate', 'raptor'); if (!p) throw new Error('no pair for the grab');
      c.api.fight.start(p[0], p[1]);
      for (let i = 0; i < 900 && !window.__log.includes('grabstart'); i++) window.__step(1);
      if (!window.__log.includes('grabstart')) throw new Error('no grab after the fight');
      // the whole grab in real frames: 7 s of grab time at the scene's slow speed
      const slow = c.api.fight.scene ? c.tw('grabSlow') : 1, total = ['tDown', 'tOmen', 'tDive', 'tGrab', 'tLift', 'tFling', 'tExit'].reduce((s, k) => s + c.tw(k), 0) * c.tw('grabPace') / slow;
      if (!c.api.fight.scene) throw new Error('the grab has no camera scene');
      window.__sheet(); let f = 0;
      for (let i = 0; i < 12; i++) { const t = total * (i + 0.5) / 12.3, to = Math.round(t * 60); if (to > f) { window.__step(to - f - 1); f = to; } window.__snap(`grab ${t.toFixed(2)} s  ${c.state}${c.api.fight.scene ? ' scene' : ''}`); }
      for (const n of ['grab', 'fling']) if (!window.__log.includes(n)) throw new Error('no ' + n + ' event during the grab');
    }));
  } catch (e) { failed++; console.log('FAIL ' + String(e.message || e).split('\n')[0]); } finally { await browser.close(); server.close(); }
  if (errors.length) { failed++; console.log('page errors:\n  ' + [...new Set(errors)].slice(0, 8).join('\n  ')); }
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
