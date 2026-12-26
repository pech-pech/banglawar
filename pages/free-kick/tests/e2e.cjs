// Floodlight Free Kick end to end (CONTRACT section 9). One PASS/FAIL line per step, exit 1 on any FAIL. About a minute.
//   NODE_PATH=$(npm root -g) node tests/e2e.cjs [--gl]      needs dist/main.js (tools/bundle_game.mjs free-kick); --gl forces WebGL2
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, execSync } = require('child_process');
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const GAME = path.resolve(__dirname, '..'), PAGES = path.resolve(GAME, '..');
const GL = process.argv.includes('--gl');
const VIEW = { width: 344, height: 882 };
const T0 = Date.now();
const errors = [];
let passed = 0, failed = 0, page, context, base, webgpuSeen = false;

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
    const f = path.join(root, p);
    fs.readFile(f.startsWith(root + path.sep) ? f : '', (e, body) => {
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
async function dragKick() {
  const x = VIEW.width / 2, y = VIEW.height * 0.62;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(x - (20 * i) / 8, y + (170 * i) / 8); await sleep(30); }
  await page.mouse.up();
}
async function tapsKick() {
  for (let i = 0; i < 6 && (await phase()) === 'kick'; i++) { await page.mouse.click(VIEW.width / 2, VIEW.height * 0.68); await sleep(550); }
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

// ---------- run ----------
async function main() {
  if (!fs.existsSync(path.join(GAME, 'dist', 'main.js'))) { console.log('FAIL dist :: dist/main.js missing, run tools/bundle_game.mjs free-kick'); process.exit(1); }
  const server = await serve(makeSite());
  base = `http://127.0.0.1:${server.address().port}/free-kick/`;
  const args = GL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'];
  const browser = await limit(pw.chromium.launch({ args }), 20000, 'browser launch');
  context = await browser.newContext({ viewport: VIEW, hasTouch: false, permissions: ['clipboard-read', 'clipboard-write'] });
  page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon\.ico/.test((m.location() || {}).url || '')) errors.push(m.text().slice(0, 300) + ' @ ' + ((m.location() || {}).url || '')); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e)));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'e2e' : undefined).catch(() => {}));

  const booted = await step('boot', 30000, async () => {
    await page.goto(base + '?seed=7&noaudio=1&q=low' + (GL ? '&gl=1' : ''), { timeout: 20000 });
    await ready();
  });
  if (booted) await flow();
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

async function flow() {
  // On WebGPU a black picture reloads once into WebGL2 (main.js checkPicture): let that settle before playing.
  await step('picture is visible behind the title', 45000, async () => {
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
  });
  await step('test states >= 24', 5000, async () => {
    const n = await page.evaluate(async () => (await window.__test.states()).length);
    must(n >= 24, 'only ' + n); return n + ' states';
  });
  await step('new career opens offers', 10000, async () => {
    await tap('^new career');
    await tryTap('^(start|confirm|begin|yes)');   // only if a confirm or name step is shown
    await phaseIn(['offers'], 5000);
  });
  await step('offers to bargain', 8000, async () => {
    const v = await view();
    await tap(esc(v.clubs[0].name));
    await tryTap('^(pick|talk|choose|bargain)', 500);
    await phaseIn(['bargain'], 4000);
  });
  await step('reload resumes: bargain', 25000, resumes);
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
  await step('drag kick (pointer)', 35000, async () => {
    await tryTap('^drag$', 500);
    await dragKick();
    await landed();
  });
  await step('reload resumes: result', 25000, resumes);
  await step('result continues', 8000, async () => {
    await tap('^resultContinue$'); await phaseIn(['perk', 'kick', 'map', 'careerEnd'], 4000);
  });
  await step('3 taps kick (pointer)', 45000, async () => {
    if ((await phase()) !== 'kick') await goto('kick-taps');
    await aimReady();
    await tryTap('3 ?taps', 1500);
    await tapsKick();
    await landed();
  });
  await step('__fk.kick scores a result', 40000, async () => {
    await goto('kick'); await aimReady();
    await page.evaluate(() => window.__fk.kick({ yaw: 0.14, pitch: 0.2, power: 0.75, side: 0.3, top: 0, shot: 'curl', quality: 1 }));
    await landed();
    return (await page.evaluate(() => window.__fk.career.state.last && window.__fk.career.state.last.outcome)) || '';
  });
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
    await phaseIn(['points', 'map'], 4000);
  });
  await step('points placed', 12000, async () => {
    await goto('points');
    const v = await view(), s = v.football[0];
    await tap(esc(s.name));
    await tryTap('^(place|confirm|add)', 500);
    await waitFor(async () => page.evaluate(({ id, lv }) => window.__fk.career.state.skills[id].lv > lv, { id: s.id, lv: s.lv }), 4000, s.name + ' to gain a level');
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
    await tap('settings|camera');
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
    await tap('settings|camera');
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

setTimeout(() => { console.log('FAIL watchdog :: run over 240 s'); process.exit(1); }, 240000).unref();
main().catch((e) => { console.log('FAIL e2e :: ' + ((e && e.stack) || e)); process.exit(1); });
