// Glass Archery, the projectile looks (CONTRACT "SLICE 6"). Helpers and style from tests/e2e-score.cjs.
// One PASS/FAIL line per check, exit 1 on any FAIL.
//   flock /tmp/ga/gl0.lock env NODE_PATH=$(npm root -g) node tests/e2e-looks.cjs [--only cycle,tap] [--src 1] [--out dir] [--minutes 8]
// --only takes ids, so parts can run in parallel processes (one per GL slot); without it everything runs in turn:
//   cycle tap persist settings classic same layout reduced wasps fire water butterflies snowflake    (about 1 min each on software GL)
// All parts but persist run the classic single page (?classic=1), whose window.__test drives the game by 60 Hz frames.
// persist runs score mode (shell + one realm per world). classic always serves src/, to compare with looks.js left out.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const SEED = 7, KEY = 'glass-archery-v1', T0 = Date.now();
const NAMES = { wasps: 'Wasps', fire: 'Fire arrow', water: 'Water', butterflies: 'Butterflies', snowflake: 'Snowflake', classic: 'Classic arrow' };
const FIVE = ['wasps', 'fire', 'water', 'butterflies', 'snowflake'], SIX = [...FIVE, 'classic'];
const IDS = ['cycle', 'tap', 'persist', 'settings', 'classic', 'same', 'layout', 'reduced', ...FIVE];
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783], [816, 568]];
const VIEW = { width: 475, height: 638 }, SMALL = { width: 240, height: 320 };
const MORE_TRIS = 3200, MAX_TRIS = 400000;

function die(msg) { console.log('FAIL args :: ' + msg); process.exit(1); }
const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!['only', 'out', 'src', 'minutes'].includes(k) || process.argv[i + 1] === undefined) die('use --only id[,id] --src 1 --out dir --minutes n');
  args[k] = process.argv[i + 1];
}
const SRC = args.src === '1';
const OUT = path.resolve(args.out || path.join(os.tmpdir(), 'glass-e2e-looks'));
const PART_MS = (Number(args.minutes) || 8) * 60000;
const only = args.only ? args.only.split(',') : null;
if (only && only.some((id) => !IDS.includes(id))) die('unknown --only, use: ' + IDS.join(' '));

let passed = 0, failed = 0, tag = '';
function ok(cond, name, extra) {
  if (cond) { passed++; console.log(`PASS ${tag}${name}`); }
  else { failed++; console.log(`FAIL ${tag}${name}` + (extra !== undefined && extra !== '' ? ' :: ' + String(extra).slice(0, 500) : '')); }
  return !!cond;
}
function done() {
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s, shots in ${OUT}`);
  process.exit(failed || !passed ? 1 : 0);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const first = (e) => String(e && e.message || e).split('\n')[0];

// ---------- static server on a copy of pages/ (stamped as deployed) ----------
function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glass-looks-'));
  for (const d of ['_shared', 'glass-archery']) if (fs.existsSync(path.join(PAGES, d))) fs.cpSync(path.join(PAGES, d), path.join(dir, d), { recursive: true });
  const stamp = path.join(PAGES, '..', 'tools', 'stamp_build.py');
  try { execFileSync('python3', ['-I', stamp, dir], { stdio: 'ignore' }); } catch (e) { console.log('note: stamp_build.py not run, serving unstamped files'); }
  return dir;
}
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
let srcNow = SRC, noLooks = false;      // noLooks: src/looks.js answers 404, so the game is the one without the switch
function serve(root) {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = noLooks && p.endsWith('/src/looks.js') ? '' : path.join(root, p);
    fs.readFile(f.startsWith(root) ? f : '', (e, body) => {
      if (e) { r.writeHead(404); return r.end(); }
      if (srcNow && /glass-archery\/(index|realm)\.html$/.test(p)) body = Buffer.from(String(body).replace(/dist\/(main|shell)\.js/g, 'src/$1.js').replace(/<script src="\.\.\/_shared\/update\.js"[^>]*><\/script>/, '')
        .replace('<head>', '<head><script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script>'));
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      r.end(body);
    });
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port })));
}

// ---------- page helpers ----------
let page, context, base;
let errors = [];
const limit = (p, ms, what) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout: ' + what)), ms); })]).finally(() => clearTimeout(t));
};
/** Top page only: the live realm of score mode. */
function helpers() {
  if (window !== window.top) return;
  const E = window.__E = {};
  E.live = () => [...document.querySelectorAll('iframe')].find((f) => f.style.opacity === '1')?.contentWindow || null;
  E.ctx = () => E.live()?.__gaRealm?.ctx || null;
}
async function open(browser, { viewport = VIEW, seeded } = {}) {
  if (context) await context.close().catch(() => {});
  context = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
  errors = [];
  const mine = errors;
  context.on('console', (m) => {
    const url = (m.location() || {}).url || '';
    if (m.type() === 'error' && !/favicon\.ico/.test(url)) mine.push(m.text() + ' @ ' + url);
  });
  context.on('page', (p) => p.on('pageerror', (e) => mine.push('pageerror: ' + (e.message || e))));
  await context.addInitScript(helpers);
  if (seeded) await context.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('e2e-seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e-seeded', '1'); } } catch (_) { /* about:blank */ } }, [KEY, JSON.stringify(seeded)]);
  page = await context.newPage();
  page.setDefaultTimeout(60000);
}
const noErrors = () => ok(!errors.length, 'zero console errors', errors.slice(0, 4).join(' ; '));
const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);

// ---- the classic single page ----
const EVENTS = ['release', 'draw', 'cancel', 'bounce', 'break', 'cover', 'arrowend', 'shotdone'];
async function load(quality = 'low') {
  await page.goto(base + '?classic=1&still&seed=' + SEED, { timeout: 120000 });
  await page.waitForFunction(() => window.__test && window.__test.booted, null, { timeout: 180000, polling: 100 });
  await page.evaluate(([names, q]) => {
    window.__ev = [];
    const c = window.__test.ctx;
    for (const n of names) c.bus.on(n, (d = {}) => window.__ev.push({ n, pts: d.pts, ring: d.ring, disc: d.disc, bounces: d.bounces, hits: d.hits, covers: d.covers }));
    c.setQuality?.(q);
  }, [EVENTS, quality]);
}
const step = (n) => limit(page.evaluate(async (n) => { await window.__test.step(n); }, n), 180000, 'step(' + n + ')');
const goto = (name) => limit(page.evaluate(async (n) => { await window.__test.goto(n); }, name), 180000, 'goto ' + name);
const events = (name) => page.evaluate((n) => window.__ev.filter((e) => !n || e.n === n), name || null);
const clearEvents = () => page.evaluate(() => { window.__ev.length = 0; });
/** The switch and the flight in one read. */
const L = () => page.evaluate(() => {
  const c = window.__test.ctx, k = c.api.looks, f = c.flight, b = document.querySelector('.lookbtn');
  return { id: k?.id, shot: k?.shot, color: k?.color, state: c.state, flight: !!f, s: f?.s, len: f?.path?.len, timeScale: c.timeScale, reduced: !!c.reduced,
    name: (b?.querySelector('.lkname') || b)?.textContent.trim(), aria: b?.getAttribute('aria-label'), html: b?.innerHTML };
});
const hasSwitch = async () => ok(await page.evaluate(() => !!window.__test.ctx.api.looks && !!document.querySelector('.lookbtn')),
  'the looks module and the HUD button are there', errors.slice(0, 3).join(' ; '));
/** A new look is built and compiled before it is swapped in: frames until `shot` is the pick. */
async function inUse(id) {
  let v = await L();
  for (let i = 0; i < 80 && v.shot !== id; i++) { await step(2); await sleep(60); v = await L(); }
  if (v.shot !== id) throw new Error(`look ${id} never came into use: ${JSON.stringify({ id: v.id, shot: v.shot, state: v.state })} ${errors.slice(0, 2).join(' ; ')}`);
  await step(30);                       // the grow-in
}
async function pick(id) { await page.evaluate((id) => window.__test.ctx.api.looks.pick(id), id); await inUse(id); }
const release = async (a) => {
  await clearEvents();
  if (!(await page.evaluate((a) => window.__test.ctx.api.play.shoot(a), a))) throw new Error('play.shoot refused angle ' + a + ' ' + JSON.stringify(await L()));
};
async function finishShot() {
  for (let i = 0; i < 300; i++) {
    const v = await L();
    if (!v.flight && (v.state === 'aim' || v.state === 'end') && (await events('shotdone')).length) return;
    await step(20);
  }
  throw new Error('shot never finished');
}
const logged = () => page.evaluate(() => JSON.parse(window.__test.ctx.api.ui.report()));
const button = () => page.locator('.lookbtn');
async function centre() { const r = await button().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }
/** A real finger on the button: nothing forced, so something lying over it is a failure. */
async function tap() { const [x, y] = await centre(); await page.mouse.click(x, y); }

// ---- score mode ----
const booted = () => page.waitForFunction(() => window.__test?.booted && window.__E.ctx() && document.querySelector('#score .sc-menu.on'), null, { timeout: 180000, polling: 100 });
const sstep = (n) => limit(page.evaluate(async (n) => { await window.__E.live().__test.step(n); }, n), 180000, 'step(' + n + ')');
const R = () => page.evaluate(() => {
  const E = window.__E, c = E.ctx(), r = window.__gaHost.run, b = E.live()?.document.querySelector('.lookbtn');
  return { id: c?.api.looks?.id, shot: c?.api.looks?.shot, state: c?.state, flight: !!c?.flight, level: c?.level, stage: r?.stage, phase: r?.phase, name: (b?.querySelector('.lkname') || b)?.textContent.trim() };
});
async function sready(n) {
  await page.waitForFunction((n) => { const r = window.__gaHost.run; return r && r.stage === n && r.phase === 'play' && !document.querySelector('#score .sc-curtain.live') && window.__E.ctx(); }, n, { timeout: 180000, polling: 100 });
  await sstep(1);
  let v = await R();
  for (let i = 0; i < 40 && !(v.state === 'aim' && !v.flight); i++) { await sstep(30); v = await R(); }
  if (v.state !== 'aim') throw new Error('stage ' + n + ' never reached aim, state=' + v.state);
  return v;
}
async function splay() { await page.locator('#score .on [data-act=play]:not([data-size=big])').click({ timeout: 60000 }); return sready(1); }
const nextUp = () => page.waitForFunction(() => window.__test.next?.state === 'ready', null, { timeout: 180000, polling: 100 });
async function realmTap() {
  const h = await page.evaluateHandle(() => window.__E.live().document.querySelector('.lookbtn'));
  const el = h.asElement();
  if (!el) throw new Error('no .lookbtn in the live world');
  await el.click({ timeout: 15000 });
}

// ---------- the parts ----------
const JOBS = {
  async cycle(browser) {
    await open(browser);
    await load();
    if (!(await hasSwitch())) return;
    await goto('aim');
    let v = await L();
    ok(v.id === 'wasps' && v.name === 'Wasps', 'fresh install: the look is Wasps and the button says so', `${v.id} "${v.name}"`);
    await inUse('wasps');
    const seen = [], wrong = [];
    for (let i = 0; i < 6; i++) {
      v = await L();
      seen.push(v.id);
      const next = FIVE[(FIVE.indexOf(v.id) + 1) % 5];
      if (v.name !== NAMES[v.id] || v.aria !== `Projectile: ${NAMES[v.id]}. Tap for ${NAMES[next]}`) wrong.push(`${v.id}: "${v.name}" aria "${v.aria}"`);
      await tap();
      const at = await L();
      if (at.name !== NAMES[next]) wrong.push(`after the tap the button says "${at.name}" not ${NAMES[next]}`);
      await inUse(next);
    }
    ok(seen.join() === [...FIVE, 'wasps'].join(), 'the button cycles wasps, fire, water, butterflies, snowflake and wraps', seen.join());
    ok(!wrong.length, 'name and aria-label follow each tap at once', wrong.join(' ; '));
    ok((await saved()).look === 'fire', 'the pick is saved under `look`', JSON.stringify(await saved()));
    ok((await events('release')).length === 0 && (await events('draw')).length === 0 && (await L()).state === 'aim', 'taps in aim never start an aim or a shot', JSON.stringify(await events()));
    noErrors();
  },

  async tap(browser) {
    await open(browser);
    await load();
    if (!(await hasSwitch())) return;
    await goto('aim');
    await pick('fire');
    await clearEvents();
    await release(-Math.PI * 0.62);
    await step(6);
    const a = await L();
    await step(6);
    const b = await L();
    await tap();
    const c = await L();
    ok(c.id === 'water' && c.name === 'Water', 'a tap in flight picks the next look and shows its name', `${c.id} "${c.name}"`);
    ok(c.shot === 'fire' && c.flight, 'the arrow in the air keeps its look', `shot ${c.shot} flight ${c.flight}`);
    await step(6);
    const d = await L();
    const before = b.s - a.s, after = d.s - c.s;
    ok(d.flight && d.shot === 'fire' && d.len === a.len && after > before * 0.6 && after < before * 1.4, 'the tap does not skip or change the flight', `6 frames flew ${before} before, ${after} after`);
    ok((await events('release')).length === 1 && !(await events('draw')).length, 'the tap starts no aim and no second shot', JSON.stringify(await events()));
    await finishShot();
    await step(30);
    await inUse('water');
    const e = await L();
    ok(e.shot === 'water', 'after the shot the next look is on the bow', e.shot);
    ok(c.html !== e.html, 'in flight the button carries a "next shot" mark that goes when it is in use', 'button markup is the same in flight and after');
    const shots = (await logged()).shots;
    ok(shots.at(-1)?.look === 'fire', 'the report logs the shot with the look it flew with', JSON.stringify(shots.slice(-1)));
    // an aim drag that begins on the yard and ends over the button
    await goto('aim');
    await clearEvents();
    const was = (await L()).id;
    const [x, y] = await centre();
    await page.mouse.move(VIEW.width * 0.6, VIEW.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 8 });
    await step(2);
    await sleep(150);
    await page.mouse.up();
    await step(2);
    ok((await events('release')).length === 1 && (await L()).id === was, 'an aim drag passes over the button: it shoots and the look stays', `${(await events('release')).length} releases, look ${(await L()).id} was ${was}`);
    noErrors();
  },

  async persist(browser) {
    await open(browser, { viewport: VIEW });
    const load = async () => { await page.goto(base + '?tier=0&seed=' + SEED, { timeout: 120000 }); await booted(); };
    await load();
    let v = await splay();
    if (!ok(v.id === 'wasps' && v.name === 'Wasps', 'score mode, fresh install: Wasps', `${v.id} "${v.name}" ${errors.slice(0, 2).join(' ; ')}`)) return;
    await realmTap();
    ok((await R()).id === 'fire' && (await saved()).look === 'fire', 'score mode: a tap picks and saves', JSON.stringify([await R(), (await saved()).look]));
    await page.reload(); await booted();
    v = await splay();
    ok(v.id === 'fire' && v.name === 'Fire arrow', 'the choice survives a reload', `${v.id} "${v.name}"`);
    await nextUp();                      // the next world stands already, built with the old pick
    await realmTap();
    await limit(page.evaluate(() => window.__test.swap()), 180000, 'swap');
    v = await sready(2);
    for (let i = 0; i < 40 && v.shot !== 'water'; i++) { await sstep(3); await sleep(60); v = await R(); }
    ok(v.id === 'water' && v.shot === 'water' && v.name === 'Water', 'a world built before the tap gets the new choice', `${v.level}: id ${v.id} shot ${v.shot} "${v.name}"`);
    await page.evaluate(() => { const c = window.__E.ctx(); window.__E.went = c.api.play.shoot(-Math.PI * 0.62); });
    for (let i = 0; i < 100 && (await R()).flight; i++) await sstep(20);
    await sstep(5);
    const rep = await page.evaluate(() => JSON.parse(window.__gaHost.report()));
    ok(rep.shots?.length > 0 && rep.shots.at(-1).look === 'water', 'score report: shots carry `look`', JSON.stringify(rep.shots?.slice(-2)));
    noErrors();
  },

  async settings(browser) {
    await open(browser);
    await load();
    if (!(await hasSwitch())) return;
    await goto('aim');
    await page.locator('#s-hud [data-act=settings]').click();
    const got = await page.evaluate(() => {
      const s = document.getElementById('s-settings'), all = [...s.querySelectorAll('[data-act=setlook]')];
      const h = [...s.querySelectorAll('h3')].find((x) => x.textContent.trim() === 'Projectile look');
      const t = [...s.querySelectorAll('h3')].find((x) => /tweak/i.test(x.textContent));
      const after = (a, b) => !!a && !!b && !!(a.compareDocumentPosition(b) & 4);
      return { ids: all.map((b) => b.dataset.v), pressed: all.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.v),
        h3: !!h, top: after(t, h) && after(h, document.getElementById('tweaks')?.querySelector('.group')), report: !!s.querySelector('[data-act=report]') };
    });
    ok(got.ids.join() === SIX.join(), 'settings: six looks, classic last', got.ids.join());
    ok(got.h3 && got.top, 'settings: h3 "Projectile look" sits at the top of the Tweak menu', JSON.stringify(got));
    ok(got.pressed.join() === 'wasps', 'settings: the picked look is pressed', got.pressed.join());
    const setlook = (id) => page.locator(`#s-settings [data-act=setlook][data-v=${id}]`).click({ timeout: 15000 });
    await setlook('classic');
    ok((await L()).id === 'classic' && (await saved()).look === 'classic', 'settings: classic can be picked and is saved', JSON.stringify([await L(), await saved()]));
    const dev = await page.evaluate(() => [...document.querySelectorAll('.devbadge')].filter((e) => !e.hidden).length);
    ok(dev === 0, 'the look is not a tweak: no DEV badge', dev);
    await page.locator('#s-settings [data-act=presetsave]').click();
    const rep = await logged(), presets = (await saved()).presets || {};
    ok(rep.look === 'classic', 'report carries `look` (picked)', rep.look);
    ok(!Object.keys(rep.tweaksChanged || {}).length && Object.values(presets).every((p) => !('look' in p)), 'no tweak changed and a preset does not carry the look', JSON.stringify([rep.tweaksChanged, presets]));
    await page.locator('#s-settings [data-act=back]').click();
    await inUse('classic');
    let v = await L();
    ok(v.name === NAMES.classic && v.aria === 'Projectile: Classic arrow. Tap for Wasps', 'the HUD button follows the settings pick', `"${v.name}" ${v.aria}`);
    await tap();
    v = await L();
    ok(v.id === 'wasps', 'from classic a tap goes to wasps', v.id);
    noErrors();
  },

  /* 'classic' against the same build with src/looks.js left out: every reader then sees no switch, as before slice 6. */
  async classic(browser) {
    srcNow = true;
    const look = async (without, id) => {
      noLooks = without;
      await open(browser, { viewport: VIEW, seeded: { look: id, rideDone: true } });
      await load();
      if (!without && !(await hasSwitch())) throw new Error('no switch');
      const shots = {};
      for (const name of ['aim', 'flight']) {
        await goto(name);
        if (id !== 'classic' && name === 'aim') { await inUse(id); await goto(name); }   // classic and 'without' must run the same frames
        await page.evaluate(() => { document.getElementById('ui').style.visibility = 'hidden'; });
        shots[name] = await page.screenshot();
        fs.writeFileSync(path.join(OUT, `classic-${without ? 'without' : id}-${name}.png`), shots[name]);
        await page.evaluate(() => { document.getElementById('ui').style.visibility = ''; });
      }
      return shots;
    };
    /** Share of pixels that differ clearly, inside the box [x, y, w, h] given as parts of the picture. */
    const diff = (a, b, box = YARD) => page.evaluate(async ([a, b, box]) => {
      const read = async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        return g.getImageData(...box.map((v, i) => Math.round(v * (i % 2 ? im.height : im.width)))).data; };
      const x = await read(a), y = await read(b);
      let n = 0;
      for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n++;
      return n / (x.length / 4);
    }, [a.toString('base64'), b.toString('base64'), box]);
    // the yard only: the books floating round it drift with the load time, the arrow never leaves the yard
    const YARD = [0.17, 0.1, 0.66, 0.88], NOCK = [0.42, 0.82, 0.16, 0.14];
    try {
      const old = await look(true, 'classic'), classic = await look(false, 'classic');
      noErrors();
      const same = {};
      for (const k of Object.keys(old)) same[k] = await diff(old[k], classic[k]);
      const wasps = await look(false, 'wasps');
      for (const k of Object.keys(old)) {
        const other = await diff(old[k], wasps[k]);
        ok(same[k] < 0.0015 && other > 0.004, `${k}: classic draws the old arrow (and a look does not)`, `differs from the game without looks: classic ${(same[k] * 100).toFixed(2)} %, wasps ${(other * 100).toFixed(2)} %`);
        if (k === 'aim') {
          const n = await diff(old[k], classic[k], NOCK), w = await diff(old[k], wasps[k], NOCK);
          ok(n < 0.004 && w > 0.01, 'aim: the arrow on the string is the old one (and a look\'s is not)', `bow window: classic ${(n * 100).toFixed(2)} %, wasps ${(w * 100).toFixed(2)} %`);
          console.log(`note: classic nock window: classic ${(n * 100).toFixed(3)} %, wasps ${(w * 100).toFixed(3)} %`);
        }
        console.log(`note: classic ${k}: classic ${(same[k] * 100).toFixed(3)} %, wasps ${(other * 100).toFixed(3)} % of pixels differ`);
      }
    } finally { noLooks = false; srcNow = SRC; }
  },

  async same(browser) {
    await open(browser, { viewport: SMALL });
    await load();
    if (!(await hasSwitch())) return;
    const results = {}, logs = [];
    let angles = null;
    for (const id of ['classic', ...FIVE, 'classic again']) {
      const look = id.split(' ')[0];
      await goto('aim');
      await pick(look);
      const out = [];
      for (let k = 0; k < 2; k++) {                  // a fresh yard for each angle: one shot may take all four
        await goto('aim');
        await page.evaluate((seed) => window.__test.ctx.api.play.newStage(seed), SEED);    // a finished round moves the seed on
        await step(150);
        for (let i = 0; i < 20 && (await L()).state !== 'aim'; i++) await step(30);
        await page.evaluate(() => window.__test.clearCovers());
        angles ??= [await page.evaluate(() => window.__test.bestAngle(0)), -Math.PI * 0.12];
        await release(angles[k]);
        const f = await page.evaluate(() => { const c = window.__test.ctx, f = c.flight; return { len: f.path.len, segs: f.path.segs?.length, discs: c.stage.discs.map((d) => [+d.x.toFixed(3), +d.z.toFixed(3)]) }; });
        await finishShot();
        const ev = await events();
        out.push({ ...f, ev: ev.filter((e) => e.n !== 'draw') });
        logs.push([look, (await logged()).shots.at(-1)]);
      }
      results[id] = JSON.stringify(out);
    }
    const ref = results.classic;
    ok(ref.includes('"break"') && ref.includes('"bounce"'), 'the two shots bounce and break glass', ref.slice(0, 300));
    ok(results['classic again'] === ref, 'classic twice gives the same result (the check itself holds still)', `${results['classic again'].slice(0, 260)} VS ${ref.slice(0, 260)}`);
    for (const id of FIVE) ok(results[id] === ref, `${id}: same seed and angle give the classic result (points, bounces, rings, path length)`, `${results[id].slice(0, 220)} VS ${ref.slice(0, 220)}`);
    ok(logs.every(([id, s]) => s?.look === id), 'every logged shot carries its `look`', JSON.stringify(logs.filter(([id, s]) => s?.look !== id).slice(0, 3)));
    noErrors();
  },

  async layout(browser) {
    await open(browser, { viewport: { width: SIZES[0][0], height: SIZES[0][1] } });
    await load();
    if (!(await hasSwitch())) return;
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h });
      await sleep(150);
      for (const view of ['aim', 'third']) {
        await goto('aim');              // goto aim again gives back the top view after 'third'
        if (view === 'third') await goto('third');
        const r = await page.evaluate(() => {
          const c = window.__test.ctx, hud = document.getElementById('s-hud');
          const box = (e) => { const b = e.getBoundingClientRect(); return b.width && b.height ? { x: b.left, y: b.top, r: b.right, b: b.bottom } : null; };
          const btn = hud.querySelector('.lookbtn'), others = {};
          for (const [n, sel] of [['hint', '.hint'], ['ridehint', '.ridehint'], ['view button', '.viewbtn'], ['settings button', '.hudbtns [data-act=settings]']]) {
            const e = hud.querySelector(sel); if (!e) continue;
            const was = e.hidden; e.hidden = false; others[n] = box(e); e.hidden = was;
          }
          const g = c.api.bow.grip, pts = [];
          for (const dx of [-0.6, 0, 0.6]) for (const dz of [-0.1, 0.45]) {
            const p = c.focus.clone().set(g.x + dx, g.y, g.z + dz).project(c.camera);
            pts.push([(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]);
          }
          others.bow = { x: Math.min(...pts.map((p) => p[0])), y: Math.min(...pts.map((p) => p[1])), r: Math.max(...pts.map((p) => p[0])), b: Math.max(...pts.map((p) => p[1])) };
          const b = box(btn), over = b && document.elementFromPoint((b.x + b.r) / 2, (b.y + b.b) / 2);
          return { b, others, onTop: !!over && btn.contains(over), view: c.view };
        });
        const b = r.b, name = `${w}x${h} ${view}`;
        if (!ok(b, `${name}: the button is shown`)) continue;
        const hit = Object.entries(r.others).filter(([, o]) => o && o.x < b.r && o.r > b.x && o.y < b.b && o.b > b.y).map(([n, o]) => `${n} ${JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v) : v))}`);
        ok(!hit.length, `${name}: the button overlaps no hint, ride hint, bow, view or settings button`, `button ${Math.round(b.x)},${Math.round(b.y)}..${Math.round(b.r)},${Math.round(b.b)} hits ${hit.join(' ')}`);
        ok(b.b - b.y >= 55.5 && b.x >= 0 && b.b <= h && b.r <= w && (b.x + b.r) / 2 < w / 2 && (b.y + b.b) / 2 > h / 2 && r.onTop, `${name}: 56 px high, lower left, on screen, nothing over it`, JSON.stringify([b, r.onTop]));
        await page.screenshot({ path: path.join(OUT, `layout-${w}x${h}-${view}.png`) });
      }
    }
    noErrors();
  },

  async reduced(browser) {
    await open(browser, { viewport: SMALL });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load();
    if (!(await hasSwitch())) return;
    for (const id of FIVE) {
      await goto('aim');
      await pick(id);
      await goto('aim');
      await page.evaluate(() => window.__test.clearCovers());
      await release(await page.evaluate(() => window.__test.bestAngle(0)));
      let min = 1;
      const was = errors.length;
      for (let i = 0; i < 200 && !(await events('shotdone')).length; i++) { await step(8); min = Math.min(min, (await L()).timeScale); }
      await step(60);
      const v = await L();
      ok(v.reduced && v.shot === id && min >= 0.999 && errors.length === was && (await events('break')).length > 0, `${id}: flies, breaks and ends with reduced motion`, `reduced ${v.reduced} shot ${v.shot} min ${min} ${errors.slice(was, was + 2).join(' ; ')}`);
    }
    noErrors();
  },
};

/* One part per look: aim, flight, tail, third (nocked) and third in flight. Errors, a picture, triangles, draws, frame ms. */
const CAMS = ['aim', 'flight', 'tail', 'third', 'thirdfly'];
async function scene(cam, id) {
  if (cam === 'thirdfly') {
    await goto('third');
    await page.evaluate(() => window.__test.clearCovers());
    await release(await page.evaluate(() => window.__test.bestAngle(8)));
    await step(12);
  } else await goto(cam);
  const v = await L();
  if (v.shot !== id) throw new Error(`${cam}: shot is ${v.shot}, wanted ${id}`);
}
/** Triangles and draws of the last frame, the look's own triangles (scene meshes that came with it, the kit pool left out), frame ms. */
const measure = (id) => page.evaluate(async (id) => {
  const c = window.__test.ctx, gl = c.renderer.getContext(), px = new Uint8Array(4);
  await window.__test.step(1);
  const calls = c.stats.calls, tris = c.stats.tris;
  // The look's own meshes: all under its root `look-<id>` (every look file names it), and any other new child of the scene
  // that is not a kit pool, so nothing escapes the count. Game parts rebuild their meshes per stage (the room's screen), inside their own groups.
  let own = 0; const parts = [];
  c.scene.traverseVisible((o) => {
    if (!o.isMesh || /^look-(particles|rings)$/.test(o.name)) return;                        // the two kit pools, named by look-kit.js
    let q = o, mine = false;
    for (; q.parent && q !== c.scene; q = q.parent) { if (q.name === 'look-' + id) mine = true; if (q.parent === c.scene) break; }
    if (!mine && window.__base.has(q.uuid)) return;
    const g = o.geometry, total = (g.index ? g.index.count : g.attributes.position.count);
    const n = Math.min(total, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : Number.isFinite(g.instanceCount) ? g.instanceCount : 1);
    parts.push({ name: o.name, tris: n, in: mine ? 'look-' + id : 'stray: ' + (q.name || q.type) });
    own += n;
  });
  const t = performance.now();
  for (let i = 0; i < 6; i++) { await window.__test.step(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  return { calls, tris, own, ms: (performance.now() - t) / 6, parts };
}, id);
for (const id of FIVE) JOBS[id] = async (browser) => {
  await open(browser, { viewport: VIEW, seeded: { look: 'classic', rideDone: true } });
  await load('high');
  if (!(await hasSwitch())) return;
  await goto('aim');
  await page.evaluate(() => { window.__base = new Set(); window.__test.ctx.scene.traverse((o) => window.__base.add(o.uuid)); });
  const base = {};
  for (const cam of CAMS) { await scene(cam, 'classic'); base[cam] = await measure(id); }
  await goto('aim');
  await pick(id);
  for (const cam of CAMS) {
    const was = errors.length;
    try {
      await scene(cam, id);
      await page.screenshot({ path: path.join(OUT, `${id}-${cam}.png`) });
      const m = await measure(id), b = base[cam];
      console.log(`note: ${tag}${cam}: tris ${m.tris} (classic ${b.tris}), draws ${m.calls} (classic ${b.calls}), own tris ${Math.round(m.own)}, frame ms ${m.ms.toFixed(0)} (classic ${b.ms.toFixed(0)})`);
      ok(errors.length === was, `${cam}: zero console errors`, errors.slice(was, was + 3).join(' ; '));
      ok(m.own > 0 && m.own <= MORE_TRIS, `${cam}: the look adds geometry of at most ${MORE_TRIS} triangles besides the kit pool`, JSON.stringify(m.parts));
      if (cam.startsWith('third')) ok(m.tris <= MAX_TRIS, `${cam}: the hall third view draws at most ${MAX_TRIS} triangles`, `${m.tris} (classic ${b.tris})`);
    } catch (e) { ok(false, `${cam}: completed`, first(e) + ' ' + errors.slice(was, was + 3).join(' ; ')); }
  }
  noErrors();
};

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) { die('playwright not found. Run with NODE_PATH=$(npm root -g)'); }
  fs.mkdirSync(OUT, { recursive: true });
  const site = makeSite();
  const { server, port } = await serve(site);
  base = `http://127.0.0.1:${port}/glass-archery/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  for (const id of IDS.filter((x) => !only || only.includes(x))) {
    tag = id + ': ';
    const t = Date.now();
    try { await limit(JOBS[id](browser), PART_MS, id + ' took too long'); }
    catch (e) { ok(false, 'completed', first(e) + ' ' + errors.slice(0, 2).join(' ; ')); }
    if (context) await context.close().catch(() => {});
    context = null;
    console.log(`note: ${tag}took ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  await browser.close().catch(() => {});
  server.close();
  fs.rmSync(site, { recursive: true, force: true });
  done();
})();
