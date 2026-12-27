// Academy to legend career, end to end (CONTRACT-career.md). One PASS/FAIL line per step, exit 1 on any FAIL.
//   NODE_PATH=$(npm root -g) node tests/e2e-career.cjs [--gl] [--part=N/M]   needs dist/main.js; FK_DIST=<file> serves that file as dist/main.js
// Parts (PARTS below) each open their own browser context. Run M processes side by side with --part=1/M .. M/M.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const { execFileSync, execSync } = require('child_process');
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const GAME = path.resolve(__dirname, '..'), PAGES = path.resolve(GAME, '..');
const GL = process.argv.includes('--gl');
const VIEW = { width: 344, height: 882 };
const T0 = Date.now();
const [PART, OF] = ((process.argv.find((a) => a.startsWith('--part=')) || '--part=1/1').split('=')[1]).split('/').map(Number);
// A real v2 career (seed 1, on the map, curl 3 and power 2, one map training node), written by the last v2 code: gzip, base64.
const V2_SAVE = zlib.gunzipSync(Buffer.from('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', 'base64')).toString();
const errors = [];
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783]];
let passed = 0, failed = 0, page, context, browser, base, webgpuSeen = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function limit(p, ms, what) {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timeout ${ms} ms: ${what}`)), ms); })]).finally(() => clearTimeout(t));
}
async function step(name, ms, fn) {
  try { const note = await limit(fn(), ms, name); passed++; console.log('PASS ' + name + (note ? ' (' + note + ')' : '')); return true; }
  catch (e) {
    failed++; console.log('FAIL ' + name + ' :: ' + String((e && e.message) || e).slice(0, 400));
    if (process.env.FK_SHOTS && page) await dump(path.join(process.env.FK_SHOTS, name.replace(/\W+/g, '-'))).catch(() => {});
    return false;
  }
}
/** FK_SHOTS=<dir>: what the page looked like when a step failed. */
async function dump(file) {
  await page.screenshot({ path: file + '.png' });
  console.log(await page.evaluate(() => JSON.stringify({
    phase: window.__fk && window.__fk.career && window.__fk.career.phase, state: window.__fk && window.__fk.state(),
    play: window.__fk && window.__fk.play && window.__fk.play.state,
    buttons: [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => {
      const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return `${b.id || b.textContent.trim().slice(0, 18)}@${r.x | 0},${r.y | 0}${b.disabled ? ' off' : ''}${t && b.contains(t) ? '' : ' UNDER ' + (t ? t.tagName + '.' + t.getAttribute('class') : 'nothing')}`;
    }),
  })));
}
function must(cond, msg) { if (!cond) throw new Error(msg); }
async function waitFor(fn, ms, what) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error('waited for ' + what);
    await sleep(150);
  }
}

// ---------- static server over a copy of pages/ (stamped as deployed) ----------
function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-e2e-'));
  for (const d of ['_shared', 'free-kick']) if (fs.existsSync(path.join(PAGES, d))) fs.cpSync(path.join(PAGES, d), path.join(dir, d), { recursive: true });
  try { execFileSync('python3', ['-I', path.join(PAGES, '..', 'tools', 'stamp_build.py'), dir], { stdio: 'ignore' }); }
  catch { console.log('note: stamp_build.py not run, serving unstamped files'); }
  return dir;
}
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
function serve(root) {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    let f = path.join(root, p);
    f = f.startsWith(root + path.sep) ? f : '';
    if (process.env.FK_DIST && p === '/free-kick/dist/main.js') f = path.resolve(process.env.FK_DIST);
    fs.readFile(f, (e, body) => {
      if (e) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      r.end(body);
    });
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res(server)));
}

// ---------- page helpers ----------
const phase = () => page.evaluate(() => (window.__fk && window.__fk.career ? window.__fk.career.phase : null));
const phaseIn = (list, ms) => waitFor(async () => { const p = await phase(); return list.includes(p) ? p : null; }, ms, 'phase ' + list.join('|')).catch(async (e) => { throw new Error(e.message + ', phase is ' + (await phase())); });
const view = () => page.evaluate(() => window.__fk.career.view());
const goto = (name) => limit(page.evaluate(async (n) => { await window.__test.goto(n); }, name), 15000, 'goto ' + name).then(() => sleep(400));
const skip = () => page.evaluate(() => { try { window.__fk.skip(); } catch { /* nothing to skip */ } });

/** Real mouse click on the smallest visible control whose text, label or data-id matches. */
async function tap(pattern, ms = 4000) {
  const at = await waitFor(() => page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const hits = [];
    for (const n of document.querySelectorAll('body *')) {
      const label = [n.getAttribute('aria-label'), n.getAttribute('data-id'), n.id, n.textContent].filter(Boolean);
      if (!label.some((s) => re.test(s.trim()))) continue;
      const c = n.closest('button,[role=button],a,label,[data-id],[tabindex]') || n;
      if (c.disabled || c.getAttribute('aria-disabled') === 'true' || c.closest('[inert]')) continue;
      if (c.checkVisibility && !c.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const b = c.getBoundingClientRect();
      if (b.width < 8 || b.height < 8) continue;
      hits.push({ c, area: b.width * b.height, ctl: c.matches('button,[role=button],a,[data-id],[tabindex]') ? 0 : 1 });
    }
    hits.sort((a, b) => a.ctl - b.ctl || a.area - b.area);
    for (const h of hits) {
      h.c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = h.c.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      const top = document.elementFromPoint(x, y);
      if (top && (h.c === top || h.c.contains(top))) return { x, y };
    }
    return null;
  }, pattern), ms, `a tappable control /${pattern}/`);
  await page.mouse.click(at.x, at.y);
  await sleep(250);
}
const tryTap = (pattern, ms = 700) => tap(pattern, ms).then(() => true, () => false);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function ready() {
  await page.waitForFunction(() => window.__test && window.__test.ready && window.__fk, null, { timeout: 20000, polling: 100 });
  await limit(page.evaluate(async () => { await window.__test.ready; }), 15000, '__test.ready');
}
async function aimReady() {
  await phaseIn(['kick'], 8000);
  // the pad listens only once play is aiming (3D built, intro sweep skipped)
  await waitFor(async () => {
    const s = await page.evaluate(() => window.__fk.play && window.__fk.play.state);
    if (s === 'intro') await skip();
    return s === 'aim';
  }, 20000, 'play to be aiming');
  await sleep(300);
}
/** A real reload mid-career, then Continue on the title: same seed, phase and try. */
async function resumes() {
  const read = () => page.evaluate(() => { const c = window.__fk && window.__fk.career; return c ? { seed: c.state.seed, phase: c.phase, tryNo: c.state.tryNo, node: c.state.node } : null; });
  const before = await read();
  await page.reload({ timeout: 20000 });
  await ready();
  await tap('^continue', 6000);
  const after = await waitFor(read, 5000, 'a career after reload');
  must(JSON.stringify(after) === JSON.stringify(before), `before ${JSON.stringify(before)} after ${JSON.stringify(after)}`);
  return `${after.phase}, try ${after.tryNo}`;
}
// ---------- career helpers ----------
const state = () => page.evaluate(() => { const s = window.__fk.career.state; return { rank: s.rank, signature: s.signature, wallTrait: s.wallTrait }; });
const uiText = () => page.evaluate(() => document.querySelector('#ui').innerText);
const WIN = { outcome: 'goal', events: [], flightTime: 1.1, topSpeed: 104, bendM: 1.7, zone: 'top-right', offPost: false, shot: 'curl', quality: 1, power: 0.8, side: 0.3, top: 0, dist: 21, targetHit: true };
/** No bad words on screen. */
async function clean() {
  const bad = /\bundefined\b|\bNaN\b|\[object/.exec(await uiText());
  must(!bad, `screen text has "${bad && bad[0]}"`);
}
/** Wait for entry animations (name slam, cards rising) to end: a tap or a measure mid-flight hits the wrong spot. */
const settle = () => page.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 2500)),
  Promise.allSettled(document.getAnimations().filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime)).map((a) => a.finished))]));
/** No horizontal scroll at the four sizes. */
async function fits(what) {
  const bad = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await sleep(350);
    await settle();
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth, out = [];
      if (document.documentElement.scrollWidth > w) out.push('page ' + document.documentElement.scrollWidth);
      const root = document.querySelector('#ui .overlay') || document.querySelector('#ui');
      for (const n of root.querySelectorAll('*')) {
        if (n.closest('.toasts,.leaving,[hidden]')) continue;
        const o = getComputedStyle(n).overflowX;
        if ((o === 'auto' || o === 'scroll') && n.scrollWidth > n.clientWidth + 1) out.push(`scroller ${n.getAttribute('class')} ${n.scrollWidth}>${n.clientWidth}`);
        if (n.matches('button,input,h1,h2,p') && n.getBoundingClientRect().width) {
          const r = n.getBoundingClientRect();
          if (r.right > w + 1 || r.left < -1) out.push(`${n.tagName}.${n.getAttribute('class')} ${r.left | 0}..${r.right | 0}`);
        }
      }
      return out.slice(0, 3);
    });
    if (over.length) bad.push(`${width}x${height}: ${over.join(', ')}`);
  }
  await page.setViewportSize(VIEW);
  await sleep(350);
  must(!bad.length, `${what} overflows ${bad.join(' | ')}`);
}
/** Play through the game's own act() until `until` holds. Goals are forced done and form kept full, so trials open. */
async function drive(until, what) {
  const found = await limit(page.evaluate(async ({ src, kick }) => {
    const test = new Function('c', 's', 'return (' + src + ')');
    const fk = window.__fk, trail = [];
    for (let i = 0; i < 700; i++) {
      const c = fk.career;
      if (!c) return 'the career is gone after ' + trail.slice(-6).join(' ');
      const s = c.state, p = c.phase;
      if (test(c, s)) return '';
      trail.push(p);
      for (const g of s.rankGoals || []) { g.done = true; g.progress = g.target; }
      if (s.formMax) s.form = s.formMax;
      const v = c.view();
      let r = { ok: true };
      if (p === 'home') r = fk.act('sign', v.clauses && v.clauses.length ? { i: v.clauses[0].i ?? 0 } : {});
      else if (p === 'offers') r = fk.act('pickClub', { id: v.clubs[0].id });
      else if (p === 'bargain') r = fk.act('sign', {});
      else if (p === 'map') r = fk.act('go', { id: v.reachable[0] });
      else if (p === 'brief') r = fk.act('start', {});
      else if (p === 'kick') c.onKick({ ...kick, events: [] });
      else if (p === 'perk') r = fk.act('pick', { id: v.cards[0].id });
      else if (p === 'hub') r = fk.act('leave', {});
      else if (p === 'classPick') r = fk.act('choose', { id: v.options[0].id });
      else if (p === 'life') r = fk.act('keep', { i: 0 });
      else if (p === 'lifeChoice' || p === 'rest' || p === 'talk') r = fk.act('choose', { i: 0 });
      else if (p === 'points') r = fk.act('place', { id: (v.life || v.rows || []).find((x) => x.can !== false).id });
      else if (p === 'shop') r = fk.act('leave', {});
      else if (p === 'rankUp') r = v.cards.length ? fk.act('pick', { id: v.cards[0].id }) : fk.act('continue', {});
      else if (p === 'wallTrait') r = fk.act('choose', { id: v.options[0].id });
      else if (p === 'signature') r = fk.act('build', { traits: [v.traits[0].id, v.traits[1].id], name: v.defaultName });
      else if (p === 'careerEnd') return 'career ended (' + s.careerReason + ') at rank ' + s.rank;
      else r = fk.act('continue', {});
      if (r && r.ok === false) return `${p} refused: ${r.msg || ''}`;
      await new Promise((ok) => setTimeout(ok, 0));
    }
    return 'no route: ' + trail.slice(-8).join(' ');
  }, { src: until, kick: WIN }), 30000, 'drive to ' + what);
  must(!found, `drive to ${what}: ${found}`);
  await sleep(500);
}
/** Take the trial brief by hand, then win the kick through the career hook. */
async function winTrial() {
  await drive("c.phase === 'brief' && !!c.view().trial", 'the trial brief');
  await tap('^(start|take|play|kick|step up)');
  await aimReady();
  await page.evaluate((k) => { window.__fk.career.onKick(k); window.__fk.act('continue', {}); }, WIN);
  await phaseIn(['rankUp'], 4000);
}
async function takeReward() {
  await settle();
  const v = await view();
  if (!v.cards.length) return tap('^continue');
  await tap(esc(v.cards[0].name));   // the card is the button: a follow-up "Choose" tap would hit the next screen
}
async function rankCardOpensAndCloses(pattern) {
  await tap(pattern);
  await waitFor(() => page.evaluate(() => window.__fk.ui.overlay === 'rankCard'), 3000, 'the rank card');
  await clean();
  await fits('rank card');
  await tap('^(close|back|done)');
  await waitFor(() => page.evaluate(() => !window.__fk.ui.overlay), 3000, 'the rank card to close');
}
async function newCareer() {
  await tap('^new career');
  await tryTap('^(start|confirm|begin|yes|end career)');
}

// ---------- trees and save helpers ----------
const prog = () => page.evaluate(() => { const p = window.__fk.career.state.prog; return { level: p.level, points: p.points, cls: p.cls, nodes: p.nodes, respecs: p.respecs }; });
const trees = () => page.evaluate(() => window.__fk.career.trees());
const badgeText = () => page.evaluate(() => { const b = document.querySelector('.strip [aria-label^="Profile" i]'); return b ? b.textContent.trim() : ''; });
async function openTrees() {
  await tap('^profile');
  await tap('^skill trees');
  await waitFor(() => page.evaluate(() => window.__fk.ui.overlay === 'trees'), 3000, 'the trees overlay');
  await settle();
}
async function closeOverlay() {
  for (let k = 0; k < 3 && (await page.evaluate(() => !!window.__fk.ui.overlay)); k++) await page.keyboard.press('Escape').then(() => sleep(300));
  must(!(await page.evaluate(() => window.__fk.ui.overlay)), 'the overlay will not close');
}
const badgeLit = () => page.evaluate(() => { const n = document.querySelector('#devBadge'); return !!n && !n.hidden; });

// ---------- parts: each gets its own context, so they share no save and can run in any order ----------
/** `store`: localStorage entries written once, before the first load. Every toast is kept, they only live 2.6 s. */
async function open(store = {}) {
  context = await browser.newContext({ viewport: VIEW, hasTouch: false, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript((store) => {
    if (!localStorage.getItem('e2e:seeded')) {
      localStorage.setItem('e2e:seeded', '1');
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v);
    }
    window.__toasts = [];
    new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__toasts.push(n.textContent); })
      .observe(document, { childList: true, subtree: true });
  }, store);
  page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) errors.push(m.text().slice(0, 300) + ' @ ' + ((m.location() || {}).url || '')); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e)));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'e2e' : undefined).catch(() => {}));
}
async function booted() {
  if (!(await step('boot', 45000, async () => {
    await page.goto(base + '?seed=7&noaudio=1&q=low' + (GL ? '&gl=1' : ''), { timeout: 20000 });
    await ready();
  }))) return false;
  return step('3D settles', 60000, async () => {
    for (const end = Date.now() + 50000; ;) {
      try {
        await ready();
        await limit(page.evaluate(() => window.__fk.ready3d), 30000, '3D build');
        await sleep(3500);
        if (await page.evaluate(async () => window.__fk.backend() === 'webgpu' && !!(await window.__fk.eng.readbackCheck()))) webgpuSeen = true;
        return await page.evaluate(() => window.__fk.backend());
      } catch (e) { if (Date.now() > end || !/context was destroyed|navigation/i.test(String(e.message))) throw e; }
    }
  });
}

// ---------- run ----------
async function main() {
  if (!process.env.FK_DIST && !fs.existsSync(path.join(GAME, 'dist', 'main.js'))) { console.log('FAIL dist :: dist/main.js missing'); process.exit(1); }
  const server = await serve(makeSite());
  base = `http://127.0.0.1:${server.address().port}/free-kick/`;
  const args = GL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'];
  browser = await limit(pw.chromium.launch({ args }), 20000, 'browser launch');
  for (const [i, part] of PARTS.entries()) {
    if (i % OF !== PART - 1) continue;
    console.log('--- ' + part.name);
    try { await part(); }
    catch (e) { failed++; console.log(`FAIL ${part.name} :: ${String((e && e.message) || e).slice(0, 400)}`); }
    await limit(context.close(), 8000, 'context close').catch(() => {});
  }
  await step('no console errors', 3000, async () => {
    const lost = (e) => !webgpuSeen && !GL && e === 'pageerror: Instance dropped in popErrorScope';   // see e2e.cjs
    const real = errors.filter((e) => !lost(e));
    must(real.length === 0, `${real.length}: ${real.slice(0, 3).join(' || ')}`);
  });
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  await limit(browser.close(), 8000, 'browser close').catch(() => {});
  server.close();
  process.exit(failed ? 1 : 0);
}

async function arcPart() {
  // one old v1 career, seeded once
  await open({ 'fk1:career': JSON.stringify({ v: 1, seed: 7, phase: 'map', fame: 50, history: [{}, {}], careerStats: { goals: 12, clauses: 2, bosses: 1 } }) });
  if (!(await booted())) return;
  await step('old v1 career retired with stars banked', 8000, async () => {
    const got = await page.evaluate(() => ({ career: localStorage.getItem('fk1:career'), meta: JSON.parse(localStorage.getItem('fk1:meta') || '{}'), toasts: window.__toasts }));
    must(got.career === null, 'old save still there: ' + String(got.career).slice(0, 80));
    must(got.meta.stars > 0 && got.meta.careers === 1, `meta stars ${got.meta.stars} careers ${got.meta.careers}`);
    const toast = got.toasts.find((t) => /old career retired/i.test(t));
    must(toast && toast.includes(String(got.meta.stars)), 'toast: ' + JSON.stringify(got.toasts));
    return toast;
  });
  await step('new career opens home', 15000, async () => {
    await newCareer();
    await phaseIn(['home'], 5000);
    await clean();
  });
  await step('home fits', 15000, () => fits('home'));
  await step('reload resumes: home', 30000, resumes);
  await step('sign with a real tap', 8000, async () => { await tap('^sign'); await phaseIn(['map'], 4000); });
  await step('map: rank bar and locked trial', 8000, async () => {
    const v = await view();
    must(v.rank && v.rank.n === 1, 'view.rank ' + JSON.stringify(v.rank && v.rank.n));
    const trial = v.rows.flat().find((n) => n.id === 'trial');
    must(trial && trial.locked === true && !v.reachable.includes('trial'), 'trial node ' + JSON.stringify(trial));
    must(await page.locator('.s-map [data-id="trial"]').count(), 'no trial node on the map');
    must(/trialist/i.test(await uiText()), 'no rank name on the map');
    await clean();
  });
  await step('map fits', 15000, () => fits('map'));
  await step('rank card from the strip', 20000, () => rankCardOpensAndCloses('^rank card$'));
  await step('rank card from the map', 20000, () => rankCardOpensAndCloses('^lf-rank$'));
  await step('copy report: rank line, under 60 lines', 20000, async () => {
    await tap('^settings$');
    await tap('^game$');
    await tap('tweak menu');
    await page.evaluate(() => navigator.clipboard.writeText('')).catch(() => {});
    await tap('copy report');
    const text = await waitFor(() => page.evaluate(async () => {
      let t = '';
      try { t = await navigator.clipboard.readText(); } catch { /* textarea below */ }
      return t || [...document.querySelectorAll('textarea')].map((n) => n.value).find((s) => s.length > 40) || '';
    }), 4000, 'report text');
    const lines = text.trim().split('\n');
    for (let k = 0; k < 3 && (await tryTap('^back$', 700)); k++);
    must(lines.some((l) => /^Rank 1\b/.test(l)), 'no "Rank 1 ..." line');
    must(lines.length <= 60, lines.length + ' lines');
    return lines.length + ' lines';
  });
  await step('trial brief', 40000, async () => {
    await drive("c.phase === 'brief' && !!c.view().trial", 'the trial brief');
    const v = await view();
    must(v.trial.from && v.trial.to && v.trial.tries >= 1, JSON.stringify(v.trial));
    await clean();
    await fits('trial brief');
  });
  await step('trial kick won: rankUp', 45000, async () => {
    await winTrial();
    must((await state()).rank === 2, 'rank ' + (await state()).rank);
    await clean();
  });
  await step('rankUp fits', 15000, () => fits('rankUp'));
  await step('reload resumes: rankUp', 30000, resumes);
  await step('rankUp: pick a reward', 8000, async () => {
    must((await view()).cards.length > 0, 'no reward cards');
    await takeReward();
    await waitFor(async () => (await phase()) !== 'rankUp', 4000, 'to leave rankUp');
  });

  // ---------- trees, badge, class pick (CONTRACT-fk4) ----------
  await step('badge of free points on the profile button', 40000, async () => {
    await drive("c.phase === 'map' && s.rank === 2", 'the rank 2 map');
    const n = await page.evaluate(() => window.__fk.career.strip().points);
    must(n > 0, 'no free points after a rank up: ' + n);
    must((await badgeText()).includes(String(n)), `badge "${await badgeText()}" for ${n} points`);
    return n + ' free';
  });
  await step('trees overlay: buy a node', 25000, async () => {
    const before = await prog();
    await openTrees();
    await tap('^Artist\\b');
    await tap('^a1$|^Whip(?![a-z])');
    await tap('^buy for');
    await waitFor(async () => (await prog()).nodes.includes('a1'), 4000, 'Whip to be bought');
    must((await prog()).points === before.points - 1, `points ${before.points} to ${(await prog()).points}`);
    must((await trees()).trees[0].nodes[0].owned === true, 'treesVM does not show a1 as owned');
    await clean();
    await fits('trees');
  });
  await step('trees overlay: reset takes two taps', 20000, async () => {
    const before = await prog();
    must(before.respecs >= 1, 'no respec after a rank up: ' + before.respecs);
    await tap('^reset all');
    must((await prog()).nodes.includes('a1'), 'one tap already respecced');
    await tap('^tap again');
    await waitFor(async () => !(await prog()).nodes.length, 4000, 'the nodes to clear');
    const after = await prog();
    must(after.points === before.points + 1 && after.respecs === before.respecs - 1, JSON.stringify({ before, after }));
  });
  await step('bought nodes survive a reload', 45000, async () => {
    await tap('^a1$|^Whip(?![a-z])');
    await tap('^buy for');
    await waitFor(async () => (await prog()).nodes.includes('a1'), 4000, 'Whip to be bought again');
    const before = await prog();
    await closeOverlay();
    const n = await page.evaluate(() => window.__fk.career.strip().points);
    must(n > 0 ? (await badgeText()).includes(String(n)) : !/\d/.test(await badgeText()), `badge "${await badgeText()}" for ${n} points`);
    await resumes();
    must(JSON.stringify(await prog()) === JSON.stringify(before), 'prog changed over a reload');
  });
  await step('rank 3: class pick after the reward', 60000, async () => {
    await winTrial();
    must((await state()).rank === 3, 'rank ' + (await state()).rank);
    await takeReward();
    await phaseIn(['classPick'], 4000);
    const v = await view();
    must(v.options.map((o) => o.id).join() === 'artist,cannon,ice', JSON.stringify(v.options.map((o) => o.id)));
    await clean();
    await fits('classPick');
  });
  await step('reload resumes: classPick', 30000, resumes);
  await step('class pick with a real tap', 15000, async () => {
    const o = (await view()).options[1];
    await tap('^' + esc(o.name));
    await tryTap('^(choose|confirm|take|pick)', 500);
    await waitFor(async () => (await phase()) !== 'classPick', 4000, 'to leave the class pick');
    must((await prog()).cls === o.id, 'class ' + (await prog()).cls);
    const t = await trees();
    must(t.cls === o.id && !t.classDue, JSON.stringify({ cls: t.cls, due: t.classDue }));
    return o.name;
  });
}

async function rank4Part() {
  await open({ 'fk1:tweaks': JSON.stringify({ startRank: 4 }) });
  if (!(await booted())) return;
  await step('tweak startRank 4: DEV badge, offers', 40000, async () => {
    await newCareer();
    await phaseIn(['offers'], 5000);
    must((await state()).rank === 4, 'rank ' + (await state()).rank);
    await waitFor(badgeLit, 3000, '#devBadge');
  });
  await step('offers at rank 4 fit', 20000, async () => { await clean(); await fits('offers'); });
  await step('offers to bargain to sign (rank 4)', 30000, async () => {
    const v = await view();
    await tap(esc(v.clubs[0].name));
    await tryTap('^(pick|talk|choose|bargain)', 500);
    await phaseIn(['bargain'], 4000);
    await clean();
    await fits('bargain');
    await tap('^sign');
    await phaseIn(['map'], 4000);
  });
  await step('rank 4 trial: rank 5', 45000, winTrial);
  await step('wallTrait: choose', 25000, async () => {
    await takeReward();
    await phaseIn(['wallTrait'], 4000);
    await clean();
    await fits('wallTrait');
    const o = (await view()).options[0];
    await tap(esc(o.name));
    await tryTap('^(choose|confirm|take|pick)', 500);
    await phaseIn(['seasonEnd'], 4000);
    must((await state()).wallTrait === o.id, 'wallTrait ' + (await state()).wallTrait);
  });
  await step('rank 5 trial: signature screen', 60000, async () => {
    await drive("c.phase === 'map' && s.rank === 5", 'the rank 5 map');
    await winTrial();
    await takeReward();
    await phaseIn(['signature'], 4000);
    await clean();
  });
  await step('signature fits', 15000, () => fits('signature'));
  await step('reload resumes: signature', 30000, resumes);
  const NAME = 'Back Garden';
  await step('signature: 2 traits, typed name, build', 15000, async () => {
    const v = await view();
    await tap(esc(v.traits[0].name));
    await tap(esc(v.traits[1].name));
    await page.locator('.s-signature input').first().click();
    await page.keyboard.press('Control+A');
    await page.keyboard.type(NAME, { delay: 20 });
    await tap('^(build|make|create|name it|done|confirm)');
    await phaseIn(['seasonEnd'], 4000);
    const sig = (await state()).signature;
    must(sig && sig.name === NAME && sig.traits.length === 2, JSON.stringify(sig));
  });
  await step('signature name at the next kick', 45000, async () => {
    await drive("c.phase === 'kick' && !s.kickNode.drill", 'a match kick');
    const shots = (await view()).shots;
    must(shots.some((s) => s.name === NAME), JSON.stringify(shots));
    await aimReady();
  });
  await step('careerEnd shows the score', 45000, async () => {
    await drive("c.phase === 'careerEnd'", 'careerEnd');
    const v = await view();
    must(Number.isFinite(v.score) && v.score >= 600, 'score ' + v.score);
    must((await uiText()).replace(/[,\s]/g, '').includes(String(v.score)), `score ${v.score} not on screen`);
    await clean();
    return 'score ' + v.score;
  });
  await step('careerEnd fits', 15000, () => fits('careerEnd'));
}

async function v2Part() {
  await open({ 'fk1:career': V2_SAVE });
  if (!(await booted())) return;
  await step('a v2 save loads', 20000, async () => {
    await tap('^continue', 6000);
    await phaseIn(['map'], 5000);
    const s = await page.evaluate(() => { const s = window.__fk.career.state; return { v: s.v, skills: s.skills, points: s.points, prog: s.prog, types: s.map.rows.flat().map((n) => n.type), toasts: window.__toasts }; });
    must(s.v === 3, 'v ' + s.v);
    must(s.skills === undefined && s.points === undefined, 'old skills still there');
    must(s.prog.level === 5 && s.prog.points === 5 && s.prog.cls === null, JSON.stringify(s.prog));
    must(!s.types.includes('train'), 'a training node is still on the map');
    must(!s.toasts.some((t) => /could not be read|retired/i.test(t)), JSON.stringify(s.toasts));
    await clean();
  });
  await step('reload resumes: migrated save', 30000, resumes);
  await step('migrated career plays on to the training ground', 45000, async () => {
    await drive("c.phase === 'hub'", 'the training ground');
    await clean();
  });
}

async function screensPart() {
  await open();
  if (!(await booted())) return;
  for (const name of ['hub', 'drillEnd', 'classPick']) {
    await step(`${name} is clean and fits`, 30000, async () => {
      await goto(name);
      must((await phase()) === name, 'phase ' + (await phase()));
      await clean();
      await fits(name);
    });
  }
  await step('trees tabs are clean and fit', 60000, async () => {
    await goto('trees');
    await waitFor(() => page.evaluate(() => window.__fk.ui.overlay === 'trees'), 3000, 'the trees overlay');
    for (const tab of ['Artist', 'Cannon', 'Ice', 'Life']) {
      await tap(`^${tab}\\b`);
      await clean();
      await fits('trees ' + tab);
    }
  });
}

const PARTS = [arcPart, rank4Part, v2Part, screensPart];

setTimeout(() => { console.log('FAIL watchdog :: run over ' + (OF > 1 ? 700 : 900) + ' s'); process.exit(1); }, OF > 1 ? 700000 : 900000).unref();
main().catch((e) => { console.log('FAIL e2e-career :: ' + ((e && e.stack) || e)); process.exit(1); });
