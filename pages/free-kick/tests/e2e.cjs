// Floodlight Free Kick end to end (CONTRACT section 9). One PASS/FAIL line per step, exit 1 on any FAIL. A few minutes.
//   NODE_PATH=$(npm root -g) node tests/e2e.cjs [--gl] [--part=N/M]   needs dist/main.js (tools/bundle_game.mjs free-kick); --gl forces WebGL2
// Parts (PARTS below) do not depend on each other: each opens its own browser context. Run M processes side by side with --part=1/M .. M/M.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, execSync } = require('child_process');
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const GAME = process.env.FK_GAME || path.resolve(__dirname, '..'), PAGES = path.resolve(GAME, '..');
const GL = process.argv.includes('--gl');
const VIEW = { width: 344, height: 882 };
const T0 = Date.now();
const [PART, OF] = ((process.argv.find((a) => a.startsWith('--part=')) || '--part=1/1').split('=')[1]).split('/').map(Number);
const DRILL_IDS = ['hoops', 'bar', 'wall', 'target', 'wet'];
const errors = [];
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
    if (process.env.FK_DIST && p === '/free-kick/dist/main.js') f = path.resolve(process.env.FK_DIST);   // test a scratch bundle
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
// ---------- the thumb deck and More sheet (CONTRACT-fk2 rows 10 to 12) ----------
/** A y on the pitch: the wanted fraction of the screen, but never on the deck. */
const pitchY = (frac, gap) => page.evaluate(({ y, gap }) => { const d = document.querySelector('#fkDeck'), b = d && d.getBoundingClientRect(); return b && b.height ? Math.min(y, b.top - gap) : y; }, { y: VIEW.height * frac, gap });
const seen = (sel) => page.evaluate((s) => { const n = document.querySelector(s); if (!n) return false; const b = n.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.top < innerHeight - 4 && n.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }, sel);
const centre = (sel) => page.evaluate((s) => { const n = document.querySelector(s); if (!n) return null; const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; }, sel);
/** Which of the three tap steps is current: 0, 1, 2 (-1: none shown). */
const tapStep = () => page.evaluate(() => [...document.querySelectorAll('.fkd-step')].findIndex((n) => n.hasAttribute('aria-current') && n.getAttribute('aria-current') !== 'false'));
async function openMore() {
  if (await seen('#fkMoreSheet')) return;
  await tap('^fkMore$');
  await waitFor(() => seen('#fkMoreSheet'), 3000, '#fkMoreSheet to open');
  await sleep(350);
}
async function closeMore() {
  if (await seen('#fkMoreSheet')) await page.keyboard.press('Escape');
  await waitFor(async () => !(await seen('#fkMoreSheet')), 3000, '#fkMoreSheet to close');
}
async function useScheme(scheme) {
  await openMore();
  await tap(scheme === 'taps' ? '3 ?taps' : '^drag$');
  await closeMore();
  await waitFor(() => page.evaluate((s) => window.__fk.settings.control === s, scheme), 2000, 'control setting ' + scheme);
}
async function openCamera() {
  await openMore();
  await tap('^fkCamera$');
}
async function dragKick() {
  const x = VIEW.width / 2, y = await pitchY(0.62, 40);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(x - (20 * i) / 8, y + (170 * i) / 8); await sleep(30); }
  await page.mouse.up();
}
async function tapsKick() {
  for (let i = 0; i < 6 && (await phase()) === 'kick'; i++) { await page.mouse.click(VIEW.width / 2, await pitchY(0.68, 30)); await sleep(550); }
}
/** After a kick: skip run-up replay and wait for the result phase. */
async function landed(ms = 25000) {
  await waitFor(async () => { if ((await phase()) === 'result') return true; await sleep(700); await skip(); return (await phase()) === 'result'; }, ms, 'the kick to reach the result phase');
}
async function notBlank() {
  const shot = (await page.screenshot({ type: 'png' })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = 43; c.height = 110;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
    return seen.size;
  }, shot);
}
const camPos = () => page.evaluate(() => { const e = window.__fk.eng; return { p: e.camera.position.toArray(), fov: e.camera.fov, dist: window.__fk.T.camDist }; });
const badge = () => page.evaluate(() => { const n = document.querySelector('#devBadge'); return !!n && !n.hidden && getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden' && !n.closest('[hidden]'); });
/** Set a range input found by tweak key (data-key / id / name) or by the words of its row. */
const setRange = (key, words, value) => page.evaluate(({ key, words, value }) => {
  const re = new RegExp(words, 'i');
  const all = [...document.querySelectorAll('input[type=range]')];
  const n = all.find((i) => [i.dataset.key, i.id, i.name, i.closest('[data-key]') && i.closest('[data-key]').dataset.key].some((s) => s && (s === key || s.endsWith('-' + key) || s.endsWith('_' + key))))
    || all.find((i) => re.test(i.getAttribute('aria-label') || (i.closest('label') || i.parentElement).textContent || ''));
  if (!n) return false;
  n.value = String(value);
  n.dispatchEvent(new Event('input', { bubbles: true }));
  n.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}, { key, words, value });

// ---------- career, drill and move helpers (CONTRACT-fk4) ----------
const WIN = { outcome: 'goal', events: [], flightTime: 1.1, topSpeed: 104, bendM: 1.7, zone: 'top-right', offPost: false, shot: 'curl', quality: 1, power: 0.8, side: 0.3, top: 0, dist: 21, targetHit: true };
const st = (expr) => page.evaluate((e) => new Function('s', 'return (' + e + ')')(window.__fk.career.state), expr);
const playState = () => page.evaluate(() => window.__fk.play && window.__fk.play.state);
async function noBadWords() {
  const bad = /\bundefined\b|\bNaN\b|\[object/.exec(await page.evaluate(() => document.querySelector('#ui').innerText));
  must(!bad, `screen text has "${bad && bad[0]}"`);
}
/** The smallest visible element whose text or label matches, as its button when it sits in one. null: nothing on screen. */
const shown = (pattern) => page.evaluate((src) => {
  const re = new RegExp(src, 'i');
  let best = null;
  for (const n of document.querySelectorAll('body *')) {
    if (![n.getAttribute('aria-label'), n.textContent].some((s) => s && re.test(s.trim()))) continue;
    const c = n.closest('button,[role=button]') || n;
    if (c.checkVisibility && !c.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const b = c.getBoundingClientRect();
    if (b.width < 8 || b.height < 8 || b.bottom < 0 || b.top > innerHeight) continue;
    if (!best || b.width * b.height < best.w * best.h) best = { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, button: c.matches('button,[role=button]') };
  }
  return best;
}, pattern);
/** Play through the game's own act() until `until` holds (c = career, s = state). Goals are forced done and form kept full. */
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
      else if (p === 'kick') c.onKick({ ...kick, events: [], ...(s.kickNode && s.kickNode.drill ? { drill: { hit: 1, text: 'In.' } } : {}) });
      else if (p === 'hub') r = fk.act('leave', {});
      else if (p === 'classPick') r = fk.act('choose', { id: v.options[0].id });
      else if (p === 'perk') r = fk.act('pick', { id: v.cards[0].id });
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
const drillNow = () => page.evaluate(() => { const c = window.__fk.career; return c.phase === 'kick' ? c.view().drill : null; });
/** One real kick of the running drill (kick number k, from 0): done when the next one is aiming or the drill has ended. */
async function drillKick(k) {
  await aimReady();
  const d = await drillNow();
  must(d && d.i === k && d.of === 5 && d.hits.length === k, `before kick ${k + 1}: ${JSON.stringify(d)}`);
  await page.evaluate((k) => { window.__fk.kick(window.__fk.auto(0.95, k + 3)); }, k);
  const t = Date.now();
  await waitFor(async () => {
    if ((await phase()) === 'drillEnd') return true;
    const n = await drillNow();
    if (n && n.i === k + 1 && (await playState()) === 'aim') return true;
    if (Date.now() - t > 5000) await skip();
    return false;
  }, 30000, `drill kick ${k + 1} to finish`);
}
/** Tap a drill row on the hub like a player. */
async function startDrill(d) {
  await tap(`^(drill-?)?${esc(d.id)}$|^${esc(d.name)}`);
  if ((await phase()) === 'hub') await tryTap('^(play|start|go|take)\\b', 700);
  await phaseIn(['kick'], 5000);
}
/** Steps the game by hand with the engine stopped, so a slow software GPU cannot fly past a tap window. */
const stepUntilDipReady = () => page.evaluate(() => {
  const f = window.__fk, p = f.play;
  let time = 100;
  const step = () => { time += 1 / 60; p.update(1 / 60, time); };
  f.eng.stop();
  p.kick({ yaw: 0.5, pitch: 0.2, power: 0.8, side: 0, top: 0, shot: 'curl', quality: 1 }); // well wide: a try stays left
  for (let i = 0; i < 600; i++) { step(); if (p.sim && p.sim.dipReady) { step(); f.eng.renderOnce(); return true; } if (p.sim && p.sim.done) break; }
  return false;
});

// ---------- parts: each gets its own context, so they share no save and can run in any order ----------
/** `tweaks` are written once, before the first load. */
async function open(tweaks) {
  context = await browser.newContext({ viewport: VIEW, hasTouch: false, permissions: ['clipboard-read', 'clipboard-write'] });
  if (tweaks) await context.addInitScript((t) => { if (!localStorage.getItem('e2e:tweaked')) { localStorage.setItem('e2e:tweaked', '1'); localStorage.setItem('fk1:tweaks', JSON.stringify(t)); } }, tweaks);
  page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) errors.push(m.text().slice(0, 300) + ' @ ' + ((m.location() || {}).url || '')); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e)));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'e2e' : undefined).catch(() => {}));
}
async function boot() {
  await page.goto(base + '?seed=7&noaudio=1&q=low' + (GL ? '&gl=1' : ''), { timeout: 20000 });
  await ready();
}
/** On WebGPU a black picture reloads once into WebGL2 (main.js checkPicture): let that settle before playing. */
async function settled() {
  const end = Date.now() + 40000;
  for (;;) {
    try {
      await ready();
      await limit(page.evaluate(() => window.__fk.ready3d), 30000, '3D build');
      await sleep(3500);
      const backend = await page.evaluate(() => window.__fk.backend());
      const n = await notBlank();
      must(backend && n > 24, `backend ${backend}, ${n} colours`);
      if (backend === 'webgpu') { must(await page.evaluate(() => window.__fk.eng.readbackCheck()), 'WebGPU readback is black'); webgpuSeen = true; }
      return `${backend}, ${n} colours`;
    } catch (e) {
      if (Date.now() > end || !/context was destroyed|navigation/i.test(String(e.message))) throw e;
    }
  }
}
async function newCareer() {
  await tap('^new career');
  await tryTap('^(start|confirm|begin|yes)');   // only if a confirm or name step is shown
  await waitFor(async () => phase(), 5000, 'a career');
}
const started = async () => step('boot and 3D', 60000, async () => { await boot(); return settled(); });

async function drillPart() {
  await open();
  if (!(await started())) return;
  await step('drills: new career to the training ground', 45000, async () => {
    await newCareer();
    await drive("c.phase === 'hub'", 'the training ground');
  });
  await step('hub lists 5 drills', 10000, async () => {
    const v = await view();
    must(v.drills.map((d) => d.id).join() === DRILL_IDS.join(), 'drills ' + v.drills.map((d) => d.id));
    const text = (await page.evaluate(() => document.querySelector('#ui').innerText)).toLowerCase();
    for (const d of v.drills) must(text.includes(d.name.toLowerCase()), 'no row for ' + d.name);
    must(await shown('skill trees'), 'no Skill trees button');
    must(await shown('^to the map'), 'no To the map button');
    await noBadWords();
  });
  await step('reload resumes: hub', 30000, resumes);
  await step('drill: two kicks', 90000, async () => {
    await startDrill((await view()).drills[0]);
    await drillKick(0);
    await drillKick(1);
    await noBadWords();
  });
  await step('reload mid drill continues', 40000, async () => {
    const before = await drillNow();
    await resumes();
    const after = await drillNow();
    must(after && after.id === before.id && after.i === 2 && JSON.stringify(after.hits) === JSON.stringify(before.hits), `before ${JSON.stringify(before)} after ${JSON.stringify(after)}`);
    return `${after.id}, kick 3, hits ${after.hits}`;
  });
  await step('drill: kicks 3 to 5, then drillEnd', 120000, async () => {
    for (let k = 2; k < 5; k++) await drillKick(k);
    await phaseIn(['drillEnd'], 5000);
    const v = await view();
    must(v.hits.length === 5 && Math.abs(v.score - v.hits.reduce((a, b) => a + b, 0)) < 1e-9, JSON.stringify(v));
    must(v.xp && v.xp.gain > 0, 'no xp paid ' + JSON.stringify(v.xp));
    await noBadWords();
    return `score ${v.score}, medal ${v.medal}`;
  });
  await step('drillEnd goes to the map', 8000, async () => { await tap('^to the map'); await phaseIn(['map'], 4000); });
  // auto kicks may miss: the medal check uses 5 kicks that are hits by decree, through the career hook
  await step('medals saved after reload', 80000, async () => {
    await drive("c.phase === 'hub'", 'the next training ground');
    const id = 'bar';
    await page.evaluate(({ id, kick }) => {
      const c = window.__fk.career;
      window.__fk.act('drill', { id });
      for (let i = 0; i < 5; i++) c.onKick({ ...kick, events: [], drill: { hit: 1, text: 'In.' } });
    }, { id, kick: WIN });
    await resumes(); // pagehide saves; drillEnd comes back
    const v = await view();
    must(v.medal === 'gold', 'medal ' + v.medal);
    await tap('^to the map');
    await phaseIn(['map'], 4000);
    await resumes();
    must((await st('s.medals.bar')) === 'gold', 'medals ' + JSON.stringify(await st('s.medals')));
    await drive("c.phase === 'hub'", 'the training ground again');
    const row = (await view()).drills.find((d) => d.id === id);
    must(row.best === 'gold', 'hub row shows ' + row.best);
  });
}

async function drillKindsPart() {
  await open();
  if (!(await started())) return;
  for (const id of DRILL_IDS) {
    await step(`drill ${id}: one kick, no console errors`, 60000, async () => {
      const had = errors.length;
      await goto('hub');
      await page.evaluate((id) => { window.__fk.act('drill', { id }); }, id);
      await aimReady();
      must((await drillNow())?.id === id, 'not in drill ' + id);
      await noBadWords();
      await drillKick(0);
      must(errors.length === had, errors.slice(had, had + 3).join(' || '));
      return 'hit ' + (await drillNow()).hits[0];
    });
  }
}

async function lateDipPart() {
  await open({ startRank: 3, classPick: 1 });
  if (!(await started())) return;
  const ok = await step('late dip: Artist career at rank 3, nodes to a6', 45000, async () => {
    await newCareer();
    const bad = await page.evaluate(() => ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map((id) => [id, window.__fk.career.buyNode(id)]).filter(([, r]) => !r.ok).map(([id, r]) => id + ': ' + r.msg));
    must(!bad.length, bad.join(', '));
    await drive("c.phase === 'kick' && !s.kickNode.drill && !s.kickNode.trial", 'a match kick');
    await aimReady();
    must(await page.evaluate(() => window.__fk.play.mods.lateDip), 'mods.lateDip is off');
  });
  if (!ok) return;
  await step('late dip pill shows in flight and works once', 60000, async () => {
    must(!(await shown('^tap: late dip')), 'late dip pill before the kick');
    try {
      must(await stepUntilDipReady(), 'the sim never had dipReady');
      must(await shown('^tap: late dip'), 'no late dip pill in flight');
      await page.mouse.click(VIEW.width / 2, VIEW.height * 0.45);
      const after = await page.evaluate(() => { const p = window.__fk.play; p.update(1 / 60, 200); return { ready: p.sim.dipReady, again: p.dip() }; });
      must(!after.ready && !after.again, 'dip can be used twice ' + JSON.stringify(after));
      await sleep(300);
      must(!(await shown('^tap: late dip')), 'pill still shown after use');
    } finally { await page.evaluate(() => window.__fk.eng.start()); }
    await landed(40000);
    const u = await page.evaluate(() => ({ used: window.__fk.career.state.used, node: window.__fk.career.state.node, next: window.__fk.career.state.res.next }));
    must(u.used && u.used.dip === u.node, 'used ' + JSON.stringify(u));
    return 'next ' + u.next;
  });
  await step('late dip stays used for this match', 45000, async () => {
    if ((await st('s.res && s.res.next')) !== 'kick') return 'no try left in that match, not checked';
    await page.evaluate(() => { window.__fk.act('continue', {}); });
    await aimReady();
    try { must(!(await stepUntilDipReady()), 'dipReady on the second try of the same match'); }
    finally { await page.evaluate(() => window.__fk.eng.start()); }
    must(!(await shown('^tap: late dip')), 'late dip pill on the second try');
  });
}

async function thunderPart() {
  await open({ startRank: 6, classPick: 2 });
  if (!(await started())) return;
  const ok = await step('thunderbolt: Cannon career, nodes to c10', 45000, async () => {
    await newCareer();
    const bad = await page.evaluate(() => ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c10'].map((id) => [id, window.__fk.career.buyNode(id)]).filter(([, r]) => !r.ok).map(([id, r]) => id + ': ' + r.msg));
    must(!bad.length, bad.join(', '));
    await drive("c.phase === 'kick' && !s.kickNode.drill", 'a match kick');
    await aimReady();
  });
  if (!ok) return;
  await step('thunderbolt button arms and is spent once a season', 60000, async () => {
    const b = await shown('^thunder');
    must(b && b.button && b.h >= 55.5 && b.w >= 55.5, 'button ' + JSON.stringify(b));
    await page.mouse.click(b.x, b.y);
    await waitFor(() => page.evaluate(() => window.__fk.play.armed === true && window.__fk.play.mods.thunder === true), 3000, 'thunder to arm');
    await page.evaluate(() => { window.__fk.kick(window.__fk.auto(0.95, 3)); });
    await landed(40000);
    const u = await st('({ used: s.used, season: s.season })');
    must(u.used && u.used.thunder === u.season, 'used ' + JSON.stringify(u));
    await page.evaluate(() => { window.__fk.act('continue', {}); });
    await drive("c.phase === 'kick' && !s.kickNode.drill", 'the next match kick');
    await aimReady();
    must((await st('s.season')) === u.season, 'the season moved on, nothing to check');
    must(!(await shown('^thunder')), 'thunder button again in the same season');
    must(!(await page.evaluate(() => window.__fk.play.mods.thunder)), 'mods.thunder still on');
  });
}

// ---------- run ----------
async function mainPart() {
  await open();
  if (!(await step('boot', 30000, boot))) return;
  await step('picture is visible behind the title', 45000, settled);
  await step('test states >= 24', 5000, async () => {
    const n = await page.evaluate(async () => (await window.__test.states()).length);
    must(n >= 24, 'only ' + n);
    const names = await page.evaluate(async () => await window.__test.states());
    const missing = ['hub', 'drillEnd', 'classPick', 'trees', 'kick-drill'].filter((x) => !names.includes(x));
    must(!missing.length, 'missing states ' + missing);
    must(!names.includes('train'), 'the train state is still there');
    return n + ' states';
  });
  await step('new career opens home', 10000, async () => {
    await tap('^new career');
    await tryTap('^(start|confirm|begin|yes)');   // only if a confirm or name step is shown
    await phaseIn(['home'], 5000);
  });
  await step('reload resumes: home', 25000, resumes);
  await step('sign to map', 8000, async () => { await tap('^sign'); await phaseIn(['map'], 4000); });
  await step('reload resumes: map', 25000, resumes);
  await step('map to kick', 15000, async () => {
    const id = (await view()).reachable[0];   // row 0 is always a match
    await tap(`^(node-?)?${esc(id)}$`);
    await tryTap('^(go|travel)\\b', 400);
    await phaseIn(['brief'], 4000);
    await tap('^(start|take|play|kick|step up)');
    await phaseIn(['kick'], 4000);
  });
  await step('reload resumes: kick', 25000, resumes);
  await step('readback not blank', 40000, async () => {
    await aimReady();
    const n = await waitFor(async () => { const k = await notBlank(); return k > 24 ? k : null; }, 12000, 'more than 24 colours on screen');
    const backend = await page.evaluate(() => window.__fk.backend());
    return `${n} colours, backend ${backend}`;
  });
  await step('deck: shot chips', 15000, async () => {
    await aimReady();
    must(await seen('#fkDeck'), 'no #fkDeck while aiming');
    const read = () => page.evaluate(() => ({
      shots: window.__fk.play.mods.shots, shot: window.__fk.play.shot,
      chips: [...document.querySelectorAll('#fkDeck button[data-shot]')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => {
        const r = b.getBoundingClientRect(); return { id: b.dataset.shot, h: r.height, y: Math.round(r.y), x0: r.x, x1: r.right, on: b.getAttribute('aria-pressed') === 'true', font: parseFloat(getComputedStyle(b).fontSize) };
      }),
    }));
    const d = await read();
    must(d.chips.length === d.shots.length && d.shots.every((id) => d.chips.some((c) => c.id === id)), `chips ${d.chips.map((c) => c.id)} for shots ${d.shots}`);
    const bad = d.chips.filter((c) => c.h < 55.5 || c.font < 13 || c.x0 < -1 || c.x1 > VIEW.width + 1 || Math.abs(c.y - d.chips[0].y) > 2);
    must(!bad.length, 'chip size or row: ' + JSON.stringify(bad));
    must(d.chips.filter((c) => c.on).map((c) => c.id).join() === d.shot, 'aria-pressed does not match shot ' + d.shot);
    const other = d.chips.find((c) => c.id !== d.shot);
    if (other) {
      await page.click(`#fkDeck button[data-shot="${other.id}"]`, { timeout: 3000 });
      await waitFor(async () => { const n = await read(); return n.shot === other.id && n.chips.some((c) => c.id === other.id && c.on); }, 3000, 'chip to pick ' + other.id);
      await page.click(`#fkDeck button[data-shot="${d.shot}"]`, { timeout: 3000 });
    }
    return d.chips.length + ' chips';
  });
  await step('frame guard: triangles under 350k', 15000, async () => {
    await aimReady();
    const s = await page.evaluate(() => { window.__fk.eng.renderOnce(); const e = window.__fk.eng.stats; return { tris: e.tris, p95: e.p95, draws: e.drawCalls }; });
    console.log(`frame: ${s.tris} tris, ${s.draws} draws, p95 ${s.p95.toFixed(1)} ms`);
    must(s.tris > 0 && s.tris < 350000, s.tris + ' triangles');
    return `${s.tris} tris, p95 ${s.p95.toFixed(1)} ms`;
  });
  await step('drag kick (pointer)', 35000, async () => {
    await useScheme('drag');
    await dragKick();
    await landed();
  });
  await step('reload resumes: result', 25000, resumes);
  await step('result continues', 8000, async () => {
    await tap('^resultContinue$'); await phaseIn(['perk', 'kick', 'map', 'hub', 'careerEnd'], 4000);
  });
  await step('3 taps kick (pointer)', 45000, async () => {
    if ((await phase()) !== 'kick') await goto('kick-taps');
    await aimReady();
    await useScheme('taps');
    await tapsKick();
    await landed();
  });
  await step('__fk.kick scores a result', 40000, async () => {
    await goto('kick'); await aimReady();
    await page.evaluate(() => window.__fk.kick({ yaw: 0.14, pitch: 0.2, power: 0.75, side: 0.3, top: 0, shot: 'curl', quality: 1 }));
    await landed();
    return (await page.evaluate(() => window.__fk.career.state.last && window.__fk.career.state.last.outcome)) || '';
  });
}

async function padsPart() {
  await open();
  if (!(await started())) return;
  await step('deck: spin pad and lift ring', 25000, async () => {
    await goto('kick-drag'); await aimReady();
    const pad = await centre('#spinDial'), ring = await centre('#liftRing');
    must(pad && ring && pad.w >= 56 && ring.w >= 24, `spin ${JSON.stringify(pad)} lift ${JSON.stringify(ring)}`);
    const text = () => page.evaluate(() => document.querySelector('#fkDeck').innerText + [...document.querySelectorAll('#spinDial, #liftRing, #fkDeck [style]')].map((n) => n.outerHTML).join());
    const before = await text();
    await page.mouse.move(pad.x, pad.y); await page.mouse.down();
    await page.mouse.move(pad.x + pad.w * 0.3, pad.y, { steps: 4 }); await page.mouse.up();
    await sleep(400);
    must((await text()) !== before, 'dragging #spinDial changed nothing on the deck');
    must((await page.evaluate(() => window.__fk.play.state)) === 'aim', 'a drag on the spin pad kicked the ball');
    const hit = await page.evaluate(() => {
      const n = document.querySelector('#liftRing'), b = n.getBoundingClientRect();
      for (let y = b.top + 2; y < b.bottom; y += 4) for (let x = b.left + 2; x < b.right; x += 4) { const t = document.elementFromPoint(x, y); if (t && (t === n || n.contains(t))) return true; }
      return false;
    });
    must(hit, '#liftRing has no hittable point');
  });
  await step('3 taps: TAP button and pitch each count once', 25000, async () => {
    await goto('kick-taps'); await aimReady();
    await waitFor(async () => (await tapStep()) === 0, 3000, 'step 1 to be current');
    await page.click('#fkTap', { timeout: 3000 }); await sleep(500);
    must((await tapStep()) === 1, 'after the TAP button the step is ' + (await tapStep()));
    await page.mouse.click(VIEW.width / 2, await pitchY(0.5, 30)); await sleep(500);
    must((await tapStep()) === 2, 'after a pitch tap the step is ' + (await tapStep()));
    must(await seen('#fkBack'), 'no #fkBack at step 3');
  });
  await step('left hand mirrors the deck', 25000, async () => {
    await goto('kick-drag'); await aimReady();
    const a = await centre('#spinDial');
    const flip = async (hand) => {
      await openMore();
      await page.click('#fkHand', { timeout: 3000 });
      await closeMore();
      await waitFor(() => page.evaluate((h) => window.__fk.settings.hand === h && document.documentElement.dataset.hand === h, hand), 3000, 'hand ' + hand);
      await sleep(400);
      return centre('#spinDial');
    };
    const b = await flip('left');
    must(Math.abs(b.x - a.x) > 40 && Math.abs(a.x + b.x - VIEW.width) < 60, `spin pad ${a.x | 0} then ${b.x | 0}`);
    const c = await flip('right');
    must(Math.abs(c.x - a.x) < 4, 'spin pad did not come back');
    return `spin pad ${a.x | 0} to ${b.x | 0}`;
  });
  await step('reason line on a miss, More on the result card', 45000, async () => {
    await goto('kick'); await aimReady();
    await page.evaluate(() => window.__fk.kick({ yaw: 0, pitch: 0.5, power: 0.97, side: 0, top: 0, shot: 'curl', quality: 1 }));
    await landed();
    await waitFor(async () => { if (await seen('.fkh-result')) return true; await skip(); return false; }, 10000, 'the result card');
    const d = await page.evaluate(() => ({ outcome: window.__fk.play.result.outcome, reason: window.__fk.play.result.reason || null, card: document.querySelector('.fkh-result').textContent }));
    must(d.outcome !== 'goal', 'that kick scored');
    must(d.reason && d.reason.text && d.reason.code, `${d.outcome}: no reason on the result`);
    must(d.reason.text.length <= 38, 'reason text is ' + d.reason.text.length + ' chars');
    for (const w of ['left', 'right']) if (new RegExp(`\\b${w}\\b`, 'i').test(d.reason.text) && !/\bto [LR]\b/.test(d.reason.text)) must(d.reason.dir === w, `text "${d.reason.text}" but dir ${d.reason.dir}`);
    must(d.card.includes(d.reason.text), `card does not show "${d.reason.text}"`);
    await tap('^more$');
    await waitFor(() => seen('#fkMoreSheet'), 3000, 'More on the result card to open the sheet');
    await closeMore();
    return `${d.outcome}: ${d.reason.text}`;
  });
  await step('over miss: keeper is down 2 s later', 90000, async () => {
    let overs = 0;
    for (const pitch of [0.3, 0.34, 0.38, 0.42, 0.48]) {
      await goto('kick'); await aimReady();
      const d = await page.evaluate((pitch) => {
        const f = window.__fk, p = f.play;
        let time = 100;
        const step = () => { time += 1 / 60; p.update(1 / 60, time); };
        f.eng.stop(); // game time by hand: a slow software GPU cannot stretch the 2 s
        try {
          p.kick({ yaw: 0, pitch, power: 0.85, side: 0, top: 0, shot: 'curl', quality: 1 });
          let out = null;
          for (let i = 0; i < 600 && !out; i++) { step(); out = p.sim && p.sim.events.find((e) => e.type === 'out'); }
          if (!out || out.p[1] <= 2.44 || p.sim.events.some((e) => ['keeper', 'post', 'bar', 'wall'].includes(e.type))) return null;
          for (let i = 0; i < 120; i++) step();
          f.eng.renderOnce();
          return { state: p.state, y: Math.max(...p.keepers.map((k) => k.state.y)), hips: Math.max(...f.world.keepers.slice(0, p.keepers.length).map((k) => k.player.bones.hips.matrixWorld.elements[13])) };
        } finally { f.eng.start(); }
      }, pitch);
      if (!d) continue;
      overs++;
      must(d.y < 0.3 && d.hips < 1.25, `pitch ${pitch}: keeper y ${d.y.toFixed(2)}, hips ${d.hips.toFixed(2)} m, play ${d.state}`);
    }
    must(overs > 0, 'no kick went over the bar');
    return overs + ' over kicks';
  });
}

async function menusPart() {
  await open();
  if (!(await started())) return;
  await step('perk pick', 15000, async () => {
    await goto('perk');
    const v = await view();
    await tap(esc(v.cards[0].name));
    await tryTap('^(take|pick|choose|confirm)', 500);
    await waitFor(async () => (await phase()) !== 'perk', 4000, 'to leave the perk screen');
  });
  await step('life: draw, keep, choose', 20000, async () => {
    await goto('life');
    let v = await view();
    await tap(esc(v.cards[0].name));
    await tryTap('^keep', 500);
    await phaseIn(['lifeChoice'], 4000);
    v = await view();
    await tap(esc(v.options[0].text));
    await tryTap('^(choose|confirm)', 500);
    await phaseIn(['lifeResult'], 4000);
    await tap('^continue');
    await phaseIn(['points', 'map', 'hub'], 4000);
  });
  await step('life points placed', 12000, async () => {
    await goto('points');
    const v = await view(), rows = v.life || v.rows;
    must(rows && rows.length === 4, 'life rows ' + JSON.stringify(v).slice(0, 200));
    const row = rows.find((r) => r.can !== false);
    await tap(esc(row.name));
    await tryTap('^(place|confirm|add)', 500);
    await waitFor(async () => (await st('s.prog.life.' + row.id)) > row.lv, 4000, row.name + ' to gain a step');
  });
  await step('deck view', 10000, async () => {
    await goto('deck');
    const text = await page.evaluate(() => document.querySelector('#ui').innerText);
    must(/trouble/i.test(text) && /money/i.test(text), 'deck text lacks suits');
    await tryTap('^(close|back)', 1000);
  });
  await step('camera slider moves the camera', 20000, async () => {
    await goto('kick'); await aimReady();
    const a = await camPos();
    await openCamera();
    await tap('^camera$');   // the Camera tab
    must(await setRange('camDist', 'distance', 12), 'no camera distance slider');
    const b = await waitFor(async () => {
      await page.evaluate(() => window.__fk.eng.renderOnce());
      const c = await camPos();
      return Math.hypot(...c.p.map((x, i) => x - a.p[i])) > 0.5 ? c : null;
    }, 10000, `camera to move from distance ${a.dist}`);
    must(b.dist === 12, 'T.camDist is ' + b.dist);
    must(!(await badge()), 'camera slider lit the DEV badge');
    return `${a.dist} to ${b.dist}`;
  });
  await step('tweak lights DEV badge', 12000, async () => {
    await tap('^game$');
    await tap('tweak menu');
    await waitFor(() => setRange('gravity', 'gravity', 7), 3000, 'the gravity slider');
    must((await page.evaluate(() => window.__fk.T.gravity)) === 7, 'T.gravity did not change');
    // the HUD (badge included) is hidden under any open panel: close up, look, open again
    for (let k = 0; k < 3 && (await tryTap('^back$', 700)); k++);
    await waitFor(badge, 4000, '#devBadge to show on the kick HUD');
    await openCamera();
    await tap('^game$');
    await tap('tweak menu');
  });
  await step('preset save and load', 15000, async () => {
    const nameBox = page.locator('input[type=text]:visible').first();
    if (await nameBox.count()) await nameBox.fill('e2e');
    await tap('^save( preset)?$');
    await setRange('gravity', 'gravity', 12);
    must((await page.evaluate(() => window.__fk.T.gravity)) === 12, 'slider did not move after save');
    await tap('^load');
    await waitFor(() => page.evaluate(() => window.__fk.T.gravity === 7), 3000, 'load to restore gravity 7');
  });
  await step('report text', 10000, async () => {
    await page.evaluate(() => navigator.clipboard.writeText('')).catch(() => {});
    await tap('copy report');
    const text = await waitFor(() => page.evaluate(async () => {
      let t = '';
      try { t = await navigator.clipboard.readText(); } catch { /* fall back to a textarea */ }
      return t || [...document.querySelectorAll('textarea')].map((n) => n.value).find((s) => s.length > 40) || '';
    }), 4000, 'report text');
    const lines = text.trim().split('\n').length;
    must(text.length > 80 && lines <= 60 && /gravity/i.test(text), `${lines} lines, ${text.length} chars, gravity ${/gravity/i.test(text)}`);
    return lines + ' lines';
  });
}

const PARTS = [mainPart, drillPart, padsPart, drillKindsPart, menusPart, lateDipPart, thunderPart];

async function main() {
  if (!process.env.FK_DIST && !fs.existsSync(path.join(GAME, 'dist', 'main.js'))) { console.log('FAIL dist :: dist/main.js missing, run tools/bundle_game.mjs free-kick'); process.exit(1); }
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
    // Headless software WebGPU drops its device; three.js then rejects its pending error scopes. Excused ONLY when no
    // WebGPU picture was ever seen (the game left for WebGL2); with a working WebGPU they count.
    const lost = (e) => !webgpuSeen && !GL && e === 'pageerror: Instance dropped in popErrorScope';
    const real = errors.filter((e) => !lost(e)), n = errors.length - real.length;
    must(real.length === 0, `${real.length}: ${real.slice(0, 3).join(' || ')}`);
    return n ? `${n} "Instance dropped" rejections from the lost software WebGPU device excused` : '';
  });
  console.log('WebGPU output: ' + (webgpuSeen ? 'seen' : 'NOT seen'));
  console.log(`${passed} passed, ${failed} failed, ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  await limit(browser.close(), 8000, 'browser close').catch(() => {});
  server.close();
  process.exit(failed ? 1 : 0);
}

setTimeout(() => { console.log('FAIL watchdog :: run over ' + (OF > 1 ? 900 : 1500) + ' s'); process.exit(1); }, OF > 1 ? 900000 : 1500000).unref();
main().catch((e) => { console.log('FAIL e2e :: ' + ((e && e.stack) || e)); process.exit(1); });
