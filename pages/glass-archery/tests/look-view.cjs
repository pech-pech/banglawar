#!/usr/bin/env node
// Pictures of one projectile look. Usage:
//   NODE_PATH=$(npm root -g) node tests/look-view.cjs --look wasps --out <dir> [--bg dark|snow|grass] [--cam top|third|tail|side]
//   extra: --miss (no target), --cover (plant hit instead of glass), --file <path.js> (a look from anywhere), --zoom 2 (side), --tier 0, --reduced
// Writes <look>-<bg>-<cam>.png (9 moments) and ...-crop.png (2x round the projectile). Exit 1 on console errors.
// Takes /tmp/ga/gl0.lock or gl1.lock itself: no need to wrap it in flock.
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const flag = (n) => argv.includes('--' + n);

// ---- the GL lock: run ourselves again under flock, unless a parent already holds one
function underFlock() {
  let p = process.ppid;
  for (let i = 0; i < 8 && p > 1; i++) {
    try {
      const c = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').split('\0');
      if (/(^|\/)flock$/.test(c[0]) && c.some((a) => /\/tmp\/ga\/gl[01]\.lock/.test(a))) return true;
      p = +fs.readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' ')[1];
    } catch { return false; }
  }
  return false;
}
if (!process.env.LOOKVIEW_LOCKED && !underFlock()) {
  fs.mkdirSync('/tmp/ga', { recursive: true });
  const env = { ...process.env, LOOKVIEW_LOCKED: '1' }, until = Date.now() + 300000;
  for (;;) {
    for (const n of [0, 1]) {
      const r = cp.spawnSync('flock', ['-n', '-E', '75', `/tmp/ga/gl${n}.lock`, process.execPath, __filename, ...argv], { stdio: 'inherit', env });
      if (r.error) { console.error('[look-view] flock failed: ' + r.error.message); process.exit(1); }
      if (r.status !== 75) process.exit(r.status ?? 1);
    }
    if (Date.now() > until) { console.error('[look-view] both GL locks stayed busy for 5 minutes'); process.exit(1); }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
}

const file = opt('file'), look = opt('look', file ? path.basename(file, '.js') : null), out = opt('out');
if (!look || !out) { console.error('usage: node tests/look-view.cjs --look <id> --out <dir> [--bg dark|snow|grass] [--cam top|third|tail|side] [--miss]'); process.exit(1); }
const bg = opt('bg', 'dark'), cams = opt('cam') ? opt('cam').split(',') : ['top', 'third', 'tail', 'side'];
const root = path.resolve(__dirname, '../..');                 // the pages folder
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  const f = u === '/__look.js' && file ? path.resolve(file) : path.join(root, path.normalize(u));
  fs.readFile(f, (e, data) => {
    if (e) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(q.method === 'HEAD' ? undefined : data);
  });
});

(async () => {
  const t0 = Date.now(), errors = [];
  setTimeout(() => { console.error('[look-view] time limit (120 s) hit'); process.exit(1); }, 120000).unref();
  const { chromium } = require('playwright');
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage();
    page.on('console', (m) => {
      const s = m.text();
      if (m.type() === 'error') errors.push(s);
      else if (/\[look-view\]|THREE\./.test(s)) console.log(s);
    });
    page.on('pageerror', (e) => errors.push(String(e.stack || e)));
    const q = new URLSearchParams({ look, bg });
    if (file) q.set('file', '1');
    if (!fs.existsSync(path.resolve(__dirname, '../src/look-kit.js'))) q.set('kit', '0');
    if (flag('miss')) q.set('miss', '1');
    if (flag('cover')) q.set('cover', '1');
    if (flag('reduced')) q.set('reduced', '1');
    for (const k of ['zoom', 'tier']) if (opt(k) != null) q.set(k, opt(k));
    const dir = path.basename(path.resolve(__dirname, '..'));
    await page.goto(`http://127.0.0.1:${server.address().port}/${dir}/tests/look-view.html?${q}`);
    await page.evaluate(() => window.lookView.then(() => true));
    fs.mkdirSync(out, { recursive: true });
    for (const cam of cams) {
      const r = await page.evaluate((c) => window.lookView.then((f) => f(c)), cam);
      const name = path.join(path.resolve(out), `${look}-${bg}-${cam}${flag('miss') ? '-miss' : flag('cover') ? '-cover' : ''}`);
      for (const [suf, url] of [['', r.full], ['-crop', r.crop]]) fs.writeFileSync(`${name}${suf}.png`, Buffer.from(url.split(',')[1], 'base64'));
      console.log(`${cam}: look ${r.tris} triangles / ${r.draws} draws, kit pool +${r.pTris} / ${r.pDraws}, update ${r.ms.toFixed(2)} ms avg / ${r.msMax.toFixed(1)} max  -> ${name}.png (+ -crop)`);
    }
  } catch (e) { errors.push(String(e.stack || e)); }
  await browser.close(); server.close();
  console.log(`console errors: ${errors.length}  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  for (const e of errors.slice(0, 8)) console.error('  ' + e.slice(0, 900));
  process.exit(errors.length ? 1 : 0);
})();
