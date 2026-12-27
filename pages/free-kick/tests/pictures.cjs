// Free Kick contact sheets from the real game (CONTRACT-fk2 row 16). WebGL2 on the software GPU, seeded, time stepped by hand.
//   NODE_PATH=$(npm root -g) node tests/pictures.cjs [--size=344|475|624|704] [--only=screens,strike,keeper,wall,late,net,fk4]
// Sheet fk4 (CONTRACT-fk4): training ground, drillEnd, trees per tab, class pick, one kick per drill, Thunderbolt and Late Dip.
// Needs dist/main.js. Writes <out>/<width>-<sheet>.png and single frames in <out>/frames/. FK_OUT, FK_GAME override paths.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, execSync } = require('child_process');
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const GAME = process.env.FK_GAME || path.resolve(__dirname, '..'), PAGES = path.resolve(GAME, '..');
const OUT = process.env.FK_OUT || '/tmp/fk/out/qa';
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const SIZES = [[344, 882], [475, 638], [624, 912], [704, 783]].filter(([w]) => !arg('size') || String(w) === arg('size'));
const ONLY_ARG = arg('only'), ALL = 'screens,strike,keeper,wall,late,net,outcomes,variety,fk4', FULL = [344, 475]; // the wide sizes get the screens only
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let failed = 0;

function makeSite() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-pic-'));
  for (const d of ['_shared', path.basename(GAME)]) if (fs.existsSync(path.join(PAGES, d))) fs.cpSync(path.join(PAGES, d), path.join(dir, d), { recursive: true });
  try { execFileSync('python3', ['-I', path.join(PAGES, '..', 'tools', 'stamp_build.py'), dir], { stdio: 'ignore' }); } catch { /* unstamped is fine */ }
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

// ---------- the pure sim, in node: which inputs give which outcome ----------
function kind({ ev, o, caught }) {
  const first = ev.find((t) => t !== 'ground' && t !== 'net');
  if (o === 'goal') return 'goal';
  if (o === 'post') return 'post';
  if (first === 'keeper') return caught ? 'catch' : 'parry';
  if (first === 'wall') return 'wall';
  return first === 'out' ? 'out' : o;
}
async function search({ node, mods, T, tryNo, contact }) {
  const src = (f) => import(require('url').pathToFileURL(path.join(GAME, 'src', f)).href);
  const [{ createKickSim }, { createKeepers, createWall }, { rng, hash32 }] = await Promise.all([src('kicksim.js'), src('keeper.js'), src('rng.js')]);
  const found = { over: [], wide: [], catch: [], parry: [], wall: [], post: [] };
  const roll = rng(99), t0 = Date.now();
  for (let i = 0; i < 6000 && Date.now() - t0 < 20000 && Object.values(found).some((l) => l.length < 4); i++) {
    const u = (a, b) => roll.range(a, b);
    const inp = { yaw: u(-0.35, 0.35), pitch: u(0.06, 0.45), power: u(0.4, 0.95), side: u(-0.6, 0.6), top: u(-0.3, 0.6), shot: 'curl', quality: 1 };
    const r = rng(hash32(node.seed >>> 0, tryNo, 0));
    const keepers = createKeepers(node, T, r, mods), wall = createWall(node, T, r, mods);
    for (let t = 0; t < 1.2 + contact; t += 1 / 60) { for (const k of keepers) k.preKick(1 / 60, t < 1.2 ? null : inp); wall.update(1 / 60, t); }
    const sim = createKickSim({ node, input: inp, mods, T, r, keepers, wall });
    let caught = false, out = null;
    while (!sim.done) for (const e of sim.step()) {
      if (e.type === 'out') out = e;
      if (e.type === 'keeper') { const b = sim.ball; caught ||= b.v[2] > -0.5 && Math.hypot(...b.v) < 7 && keepers.some((k) => Math.hypot(...k.state.hands.map((h, j) => h - e.p[j])) < 0.45); }
    }
    const res = sim.result();
    let k = kind({ ev: res.events.map((e) => e.type), o: res.outcome, caught });
    if (k === 'out' && out) k = out.p[1] > 2.44 ? 'over' : 'wide';
    if (found[k] && found[k].length < 4) found[k].push({ inp, t: res.flightTime });
  }
  console.log('sim search: ' + Object.entries(found).map(([k, l]) => `${k} ${l.length}`).join(', '));
  return found;
}

// ---------- in the page: the engine loop is stopped, the game moves only when told ----------
function installStepper() {
  let time = 100;
  const fk = window.__fk;
  window.__pic = {
    /** Move the game on by `sec` in 1/60 steps and draw one frame (draw=false: no picture, fast). */
    step(sec, draw = true) {
      for (let left = sec; left > 1e-6; left -= 1 / 60) { const dt = Math.min(1 / 60, left); time += dt; fk.play.update(dt, time); fk.eng.stepLook(dt); }
      if (draw) { fk.play.update(0, time); fk.eng.renderOnce(); }
    },
    /** Step (no picture) until the play state is one of `states`. */
    until(states, max = 15) {
      for (let t = 0; t < max && !states.includes(fk.play.state); t += 1 / 30) this.step(1 / 30, false);
      return fk.play.state;
    },
  };
}

async function run(browser, base, W, H) {
  const ONLY = (ONLY_ARG || (W === 344 ? ALL : FULL.includes(W) ? ALL.replace(',outcomes,variety', '') : 'screens')).split(',');
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${W}: ${e.message || e}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test((m.location() || {}).url || '')) errors.push(`${W}: ${m.text().slice(0, 200)}`); });
  await page.goto(base + '?seed=7&noaudio=1&q=med&gl=1&soft=0', { timeout: 30000 });
  await page.waitForFunction(() => window.__test && window.__fk && window.__fk.ready3d, null, { timeout: 30000, polling: 100 });
  await page.evaluate(async () => { await window.__test.ready; await window.__fk.ready3d; window.__fk.eng.stop(); });
  await page.evaluate(installStepper);

  const ev = (fn, a) => page.evaluate(fn, a);
  const step = (sec, draw) => ev(({ sec, draw }) => window.__pic.step(sec, draw), { sec, draw: draw !== false });
  const frames = {};
  async function snap(sheet, label) {
    const file = path.join(OUT, 'frames', `${W}-${sheet}-${String((frames[sheet] ||= []).length).padStart(2, '0')}.png`);
    await page.screenshot({ path: file, timeout: 30000 });
    frames[sheet].push({ file, label });
  }
  /** A fresh, identical kick: same career seed, same node, same keeper dice. */
  async function fresh(scheme = 'drag', seed = 7) {
    await ev(async ({ scheme, seed }) => { window.__fk.skip(); window.__test.seed(seed); await window.__test.goto('kick-' + scheme); }, { scheme, seed });
    await ev(() => window.__pic.until(['aim'], 6));
    await step(1.2);
    await sleep(250);
  }
  /** Find an input with the wanted outcome by playing it through without pictures. */
  async function find(want, seed = 7) {
    for (let i = 1; i <= 25; i++) {
      await fresh('drag', seed);
      const got = await ev(({ i, want }) => {
        const fk = window.__fk;
        let inp = fk.auto(want === 'goal' ? 0.98 : 0.8, i);
        if (want === 'miss') inp = { ...inp, pitch: 0.48, power: 0.96 };
        fk.kick(inp);
        window.__pic.until(['settle', 'replay', 'done']);
        const o = fk.play.result && fk.play.result.outcome;
        return { inp, ok: want === 'miss' ? o !== 'goal' : o === want };
      }, { i, want });
      if (got.ok) return got.inp;
    }
    console.log(`note ${W}: no "${want}" kick found, using an auto kick`);
    await fresh('drag', seed);
    return ev(() => window.__fk.auto(0.98, 3));
  }
  /** Strip: kick `inp`, one picture at each time in `at` (seconds after boot contact). */
  async function strip(sheet, inp, at, seed = 7) {
    await fresh('drag', seed);
    const contact = await ev((inp) => { const fk = window.__fk, tl = fk.world.kickTimeline(inp.shot || 'curl', inp.power); fk.kick(inp); return tl.contactTime; }, inp);
    let now = 0;
    for (const a of at) {
      const t = contact + a;
      await step(Math.max(0, t - now));
      now = Math.max(now, t);
      await snap(sheet, `${a >= 0 ? '+' : ''}${a.toFixed(2)} s ${await ev(() => window.__fk.play.state)}`);
    }
  }
  async function scene(name, fn) {
    const t = Date.now();
    try { await fn(); console.log(`ok ${W} ${name} ${((Date.now() - t) / 1000).toFixed(0)} s`); }
    catch (e) { failed++; console.log(`FAIL ${W} ${name} :: ${String(e.message || e).split('\n')[0]}`); await page.mouse.up().catch(() => {}); }
  }
  const pitchY = (f) => ev((f) => { const d = document.querySelector('#fkDeck'), b = d && d.getBoundingClientRect(); return b && b.height ? Math.min(innerHeight * f, b.top - 40) : innerHeight * f; }, f);
  const click = async (sel) => { await page.click(sel, { timeout: 4000 }); await sleep(450); await step(0.05); };

  if (ONLY.includes('screens')) {
    await scene('drag idle', async () => { await fresh(); await snap('screens', 'drag idle'); });
    await scene('pull', async () => {
      await fresh();
      const x = W / 2, y = await pitchY(0.6);
      await page.mouse.move(x, y); await page.mouse.down();
      await page.mouse.move(x - 28, y + H * 0.24, { steps: 6 });
      await step(0.9); await snap('screens', 'pull');
      await page.mouse.move(x, y, { steps: 3 }); await page.mouse.up(); // below the cancel power
    });
    await scene('3 taps', async () => {
      await fresh('taps');
      for (let i = 1; i <= 3; i++) {
        await step(0.45); await snap('screens', 'taps ' + i);
        if (i < 3) await click('#fkTap');
      }
    });
    await scene('more sheet', async () => { await fresh(); await click('#fkMore'); await snap('screens', 'more sheet'); });
    await scene('left hand', async () => {
      await click('#fkHand');
      await page.keyboard.press('Escape'); await sleep(450); await step(0.3);
      await snap('screens', 'left hand');
      await click('#fkMore'); await click('#fkHand'); await page.keyboard.press('Escape'); await sleep(300);
    });
    for (const want of ['miss', 'goal']) {
      await scene(want + ' result', async () => {
        const inp = await find(want);
        await fresh();
        await ev((inp) => { window.__fk.kick(inp); window.__pic.until(['settle']); window.__pic.step(0.5, false); window.__fk.skip(); window.__pic.until(['done']); }, inp);
        await step(1.5); await sleep(1600); await step(0.05);
        await snap('screens', want);
      });
    }
  }
  if (ONLY.includes('strike')) await scene('strike strip', async () => strip('strike', await find('goal'), [-0.3, -0.16, -0.07, -0.02, 0.03, 0.09, 0.2, 0.34]));
  if (ONLY.includes('keeper')) await scene('keeper strip', async () => strip('keeper', await find('saved'), [0, 0.2, 0.35, 0.5, 0.65, 0.85, 1.15, 1.6]));
  if (ONLY.includes('wall')) await scene('wall strip', async () => {
    let seed = 7;
    for (; seed < 40; seed++) { await fresh('drag', seed); if (await ev(() => window.__fk.play.wall.players.length >= 3)) break; }
    const inp = await ev(() => window.__fk.auto(0.95, 3));
    await strip('wall', inp, [-0.05, 0.12, 0.22, 0.32, 0.42, 0.52, 0.66, 0.85], seed);
  });
  if (ONLY.includes('late')) await scene('late flight strip', async () => strip('late', await find('goal'), [0.45, 0.6, 0.75, 0.9, 1.05, 1.2]));
  if (ONLY.includes('net')) await scene('net pocket', async () => {
    const inp = await find('goal');
    await fresh();
    await ev((inp) => { const fk = window.__fk; fk.kick(inp); for (let i = 0; i < 900 && !(fk.play.sim && fk.play.sim.events.some((e) => e.type === 'net')); i++) window.__pic.step(1 / 60, false); }, inp);
    for (const [d, a] of [[0.001, 0], [0.05, 0.05], [0.06, 0.11], [0.09, 0.2], [0.1, 0.3], [0.2, 0.5], [0.4, 0.9]]) { await step(d); await snap('pocket', `net +${a} s`); }
  });
  if (ONLY.includes('net')) await scene('net and crowd', async () => {
    const inp = await find('goal');
    await fresh();
    await ev((inp) => { window.__fk.kick(inp); window.__pic.until(['settle']); }, inp);
    for (const [d, a] of [[0, 0], [0.12, 0.12], [0.13, 0.25], [0.45, 0.7], [0.7, 1.4], [0.8, 2.2]]) { await step(d || 0.001); await snap('net', `goal +${a} s`); }
  });

  if (ONLY.includes('outcomes')) {
    await fresh();
    const found = await search(await ev(() => { const f = window.__fk, p = f.play; return JSON.parse(JSON.stringify({ node: p.node, mods: p.mods, T: f.T, tryNo: f.career.kickSetup().tryNo || 1, contact: f.world.kickTimeline('curl', 0.75).contactTime })); }));
    for (const want of ['over', 'wide', 'catch', 'parry', 'wall', 'post']) await scene('outcome ' + want, async () => {
      if (!found[want].length) throw new Error('the pure sim found no input');
      let hit = null;
      for (const c of found[want]) { // the page may differ a little from node: keep the first that shows the same thing
        await fresh();
        const got = await ev((inp) => { const f = window.__fk; f.kick(inp); window.__pic.until(['settle', 'replay', 'done']); const r = f.play.result; return r && { o: r.outcome, t: r.flightTime, ev: r.events.map((e) => e.type), caught: f.play.keepers.some((k) => k.state.caught) }; }, c.inp);
        if (got && (kind(got) === want || (kind(got) === 'out' && (want === 'over' || want === 'wide')))) { hit = { ...c, t: got.t }; break; }
      }
      if (!hit) console.log(`note ${W}: "${want}" differs in the page, showing the sim's first input`);
      const c = hit || found[want][0];
      await fresh();
      const contact = await ev((inp) => { const f = window.__fk, tl = f.world.kickTimeline(inp.shot, inp.power); f.kick(inp); return tl.contactTime; }, c.inp);
      let now = 0;
      for (const a of [0.3, 0.8, 1.6]) { const t = contact + c.t + a; await step(t - now); now = t; await snap('outcomes', `${want} +${a} s`); }
      await ev(() => { window.__fk.skip(); window.__pic.until(['done']); });
      await step(1.5); await sleep(1600); await step(0.05);
      await snap('outcomes', want + ' card');
    });
  }
  if (ONLY.includes('variety')) {
    /** The next kick, reshaped: any node type, wall size, weather or shot list without playing a career to it. */
    const custom = async (node, shots) => {
      await fresh();
      await ev(async ({ node, shots }) => {
        const f = window.__fk, s = f.career.kickSetup();
        s.node = { ...s.node, ...node, wall: { ...s.node.wall, ...node.wall } };
        if (shots) s.mods = { ...s.mods, shots };
        delete s.modsFor;
        await f.play.begin(s, {});
        f.hud.setKick({ ...f.career.view(), node: s.node, opponent: s.node.opponent }, { scheme: 'drag', shot: 'curl' });
        f.hud.setMode('aim'); f.hud.setWind(s.node.wind);
      }, { node, shots });
      await step(1.2); await sleep(250);
    };
    const flight = async (label, times) => {
      const contact = await ev(() => { const f = window.__fk, inp = f.auto(0.95, 3), tl = f.world.kickTimeline(inp.shot, inp.power); f.kick(inp); return tl.contactTime; });
      let now = 0;
      for (const a of times) { const t = Math.max(0, contact + a); await step(t - now); now = t; await snap('variety', `${label} ${a} s`); }
    };
    await scene('boss camera', async () => { await custom({ type: 'boss', danger: 3 }); await snap('variety', 'boss aim'); await flight('boss', [-0.7, -0.3, 0, 0.4]); });
    await scene('storm', async () => { await custom({ type: 'storm', rain: 1, wet: 1, wind: { x: 8, z: 0.5 } }); await snap('variety', 'storm aim'); await flight('storm', [0.5]); });
    await scene('5-man wall', async () => { await custom({ wall: { count: 5, jump: true } }); await snap('variety', 'wall 5 aim'); await flight('wall 5', [0.15, 0.4, 0.8]); });
    await scene('5 shots', async () => { await custom({}, ['curl', 'knuckle', 'dip', 'driver', 'banana']); await snap('variety', 'deck 5 shots'); });
    await scene('left hand 3 taps', async () => {
      await fresh(); await click('#fkMore'); await click('#fkHand'); await page.keyboard.press('Escape'); await sleep(300);
      await fresh('taps');
      for (let i = 1; i <= 3; i++) { await step(0.4); await snap('variety', 'left taps ' + i); if (i < 3) await click('#fkTap'); }
      await fresh(); await click('#fkMore'); await click('#fkHand'); await page.keyboard.press('Escape');
    });
  }

  // last: its second half starts new careers with changed tweaks, so nothing after it sees the old T
  if (ONLY.includes('fk4')) {
    const goto = async (name) => {
      await ev(async (n) => { window.__fk.skip(); window.__test.seed(7); await window.__test.goto(n); }, name);
      await sleep(700); await ev(() => window.__fk.eng.renderOnce());
    };
    for (const name of ['hub', 'drillEnd', 'classPick']) await scene(name, async () => { await goto(name); await snap('fk4', name); });
    await scene('trees', async () => {
      await goto('trees');
      for (const tab of ['Artist', 'Cannon', 'Ice', 'Life']) {
        await page.locator('.overlay button:visible, .overlay [role=tab]:visible').filter({ hasText: new RegExp('^\\s*' + tab) }).first().click({ timeout: 4000 });
        await sleep(500);
        await snap('fk4', 'trees ' + tab);
      }
    });
    /** Kick `inp` (null: the bot's) and stop `after` seconds past boot contact. */
    const kickTo = async (inp, after) => {
      const contact = await ev((inp) => { const f = window.__fk, i = inp || f.auto(0.95, 3), tl = f.world.kickTimeline(i.shot || 'curl', i.power); f.kick(i); return tl.contactTime; }, inp);
      await step(contact + after);
    };
    for (const id of ['hoops', 'bar', 'wall', 'target', 'wet']) await scene('drill ' + id, async () => {
      await goto('hub');
      await ev((id) => { window.__fk.act('drill', { id }); }, id);
      await sleep(400);
      await ev(() => window.__pic.until(['aim'], 6));
      await step(1.2);
      await snap('fk4', id + ' aim');
      await kickTo(null, 0.5);
      await snap('fk4', id + ' kick');
    });
    /** A new career through the title with these tweaks, these nodes bought, stopped at the first match kick. */
    const matchKick = async (tweaks, nodes) => {
      await goto('title');
      await ev((t) => Object.assign(window.__fk.T, t), tweaks);
      await page.getByRole('button', { name: /new career/i }).first().click({ timeout: 4000 });
      await sleep(400);
      if (!(await ev(() => !!window.__fk.career))) await page.getByRole('button', { name: /^(start|confirm|begin|yes)/i }).first().click({ timeout: 4000 });
      const bad = await ev(async (nodes) => {
        const f = window.__fk;
        for (const id of nodes) { const r = f.career.buyNode(id); if (!r.ok) return id + ': ' + r.msg; }
        for (let i = 0; i < 100; i++) {
          const c = f.career, v = c.view(), p = c.phase;
          if (p === 'kick' && !c.state.kickNode.drill) return '';
          if (p === 'home') f.act('sign', v.clauses.length ? { i: v.clauses[0].i ?? 0 } : {});
          else if (p === 'offers') f.act('pickClub', { id: v.clubs[0].id });
          else if (p === 'bargain') f.act('sign', {});
          else if (p === 'map') f.act('go', { id: v.reachable[0] });
          else if (p === 'brief') f.act('start', {});
          else if (p === 'life') f.act('keep', { i: 0 });
          else if (p === 'hub') f.act('leave', {});
          else if (p === 'lifeChoice' || p === 'rest' || p === 'talk') f.act('choose', { i: 0 });
          else if (p === 'shop') f.act('leave', {});
          else if (p === 'points') f.act('place', { id: (v.life || v.rows).find((x) => x.can !== false).id });
          else f.act('continue', {});
          await new Promise((ok) => setTimeout(ok, 0));
        }
        return 'no match kick reached, phase ' + f.career.phase;
      }, nodes);
      if (bad) throw new Error(bad);
      await sleep(400);
      await ev(() => window.__pic.until(['aim'], 6));
      await step(1.2); await sleep(250);
    };
    await scene('thunder button', async () => {
      await matchKick({ startRank: 6, classPick: 2 }, ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c10']);
      await snap('fk4', 'thunder button');
      await page.getByRole('button', { name: /thunder/i }).first().click({ timeout: 4000 });
      await sleep(300); await step(0.05);
      await snap('fk4', 'thunder armed');
    });
    // the four drawn aids, each while the player aims
    const hold = async () => {
      const x = W / 2, y = await pitchY(0.6);
      await page.mouse.move(x, y); await page.mouse.down();
      await page.mouse.move(x - 10, y + H * 0.12, { steps: 4 });
      await step(0.12); await sleep(200);
    };
    const letGo = async () => { await page.mouse.move(W / 2, await pitchY(0.6), { steps: 3 }); await page.mouse.up(); };
    await scene('aids: wall tell, keeper lean, last path', async () => {
      await matchKick({ startRank: 6, classPick: 1 }, ['a1', 'a2', 'a3', 'a4', 'a5', 'a7', 'i1', 'i2', 'i3']);
      const jump = await ev(() => { // the first wall that jumps
        const f = window.__fk;
        return f.play.wall.players.some((q) => q.jumps);
      });
      if (!jump) await ev(async () => { const f = window.__fk, n = f.career.state.kickNode; n.wall.jump = true; f.play.begin({ ...f.career.kickSetup(), modsFor: null }, {}); await new Promise((ok) => setTimeout(ok, 300)); window.__pic.until(['aim'], 6); });
      await step(1.2); await sleep(200);
      if (!(await ev(() => window.__fk.play.mods.wallTell && window.__fk.play.wall.players.some((q) => q.jumps)))) throw new Error('no wall tell');
      await snap('fk4', 'wall tell');
      await hold();
      await snap('fk4', 'keeper lean');
      await letGo();
      const inp = await ev(() => { const i = { ...window.__fk.auto(0.95, 3) }; i.pitch = 0.42; i.power = 0.8; return i; });
      await kickTo(inp, 0.1);
      await ev(() => { window.__pic.until(['settle', 'replay', 'done']); window.__fk.skip(); window.__fk.skip(); window.__pic.until(['done']); });
      await ev(() => window.__fk.act('continue', {}));
      await sleep(400);
      if ((await ev(() => window.__fk.career.phase)) !== 'kick') throw new Error('no second try: ' + (await ev(() => window.__fk.career.phase)));
      await ev(() => window.__pic.until(['aim'], 6)); await step(1.2); await sleep(200);
      await snap('fk4', 'last path');
    });
    await scene('aids: wind line', async () => {
      await matchKick({ startRank: 6, classPick: 3 }, ['i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7']);
      await snap('fk4', 'wind line');
    });
    await scene('late dip pill', async () => {
      await matchKick({ startRank: 3, classPick: 1 }, ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']);
      const ready = await ev(() => {
        const p = window.__fk.play;
        p.kick({ yaw: 0.2, pitch: 0.2, power: 0.8, side: 0, top: 0, shot: 'curl', quality: 1 });
        for (let i = 0; i < 600; i++) { window.__pic.step(1 / 60, false); if (p.sim && p.sim.dipReady) return true; }
        return false;
      });
      if (!ready) throw new Error('no dipReady');
      await step(0.02); await sleep(300);
      await snap('fk4', 'late dip pill');
    });
  }

  // one sheet per group
  for (const [sheet, list] of Object.entries(frames)) {
    const p = await context.newPage(), cols = Math.min(list.length, ['screens', 'variety', 'fk4'].includes(sheet) ? 5 : 4), cw = 320;
    await p.setViewportSize({ width: cols * (cw + 8) + 8, height: 600 });
    await p.setContent(`<body style="margin:0;padding:4px;background:#222;color:#fff;font:14px sans-serif;display:flex;flex-wrap:wrap">${list.map((f) =>
      `<figure style="margin:4px;width:${cw}px"><figcaption>${W}x${H} ${f.label}</figcaption><img style="width:100%" src="data:image/png;base64,${fs.readFileSync(f.file).toString('base64')}"></figure>`).join('')}</body>`);
    const out = path.join(OUT, `${W}-${sheet}.png`);
    await p.screenshot({ path: out, fullPage: true, timeout: 30000 });
    await p.close();
    console.log('sheet ' + out);
  }
  await context.close();
}

async function main() {
  if (!fs.existsSync(path.join(GAME, 'dist', 'main.js'))) throw new Error('dist/main.js missing, run tools/bundle_game.mjs free-kick');
  fs.mkdirSync(path.join(OUT, 'frames'), { recursive: true });
  const site = makeSite(), server = await serve(site);
  const base = `http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { for (const [W, H] of SIZES) await run(browser, base, W, H); }
  finally { await browser.close(); server.close(); fs.rmSync(site, { recursive: true, force: true }); }
  if (errors.length) console.log(`page errors (${errors.length}):\n` + [...new Set(errors)].slice(0, 8).join('\n'));
  console.log(failed || errors.length ? `${failed} scenes failed` : 'all scenes ok');
  process.exit(failed || errors.length ? 1 : 0);
}
setTimeout(() => { console.log('FAIL watchdog :: run over 15 min'); process.exit(1); }, 900000).unref();
main().catch((e) => { console.log('FAIL pictures :: ' + ((e && e.stack) || e)); process.exit(1); });
