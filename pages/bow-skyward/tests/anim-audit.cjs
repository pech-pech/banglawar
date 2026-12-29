// Skyward animation audit (owner: TEST). Numbers and slow-motion strips of every dinosaur kind, for the polish makers.
//   flock /tmp/gl.lock timeout 300 node tests/anim-audit.cjs [--kinds rex,horn] [--out /tmp/anim] [--base /tmp/anim-base/anim.json] [--no-strips] [--game <dir>] [--src]
//   --kinds    longneck,flyer,runner,horn,plate,rex,raptor,spino (default: all)
//   --out      folder for anim.json and the strips <kind>-walk.png, <kind>-change.png (default /tmp/anim)
//   --base     an earlier anim.json: prints old -> new
//   --game     another copy of the game folder (e.g. the git HEAD copy). --src is accepted; the unpacked src page is always used.
// What is measured, at 60 steps a second, one animal stepped alone (game frozen, random tricks off):
//   change   fastest bone turn (rad/s) in the 1.5 s after a state change that is not a trick or startle   (contract: <= 12)
//   steady   the same after those 1.5 s
//   trick    the same inside tricks and startle (for information, no limit)
//   slide    how far a planted foot (heel or toe, whichever holds) creeps over one stance, cm              (contract: < 3)
//   walk     speed, steps per second per leg, stride, stride / hip height, worst leg reach (> 1 = leg too short, foot drags)
//   turn     degrees turned while nearly standing, and steps taken for it
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { execSync } = require('child_process');
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(process.env.NODE_PATH || execSync('npm root -g').toString().trim(), 'playwright')); }

const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); if (i >= 0) return argv[i + 1]; const e = argv.find((a) => a.startsWith(`--${n}=`)); return e ? e.slice(n.length + 3) : d; };
const ALL = ['longneck', 'flyer', 'runner', 'horn', 'plate', 'rex', 'raptor', 'spino'];
const kinds = String(opt('kinds', ALL.join(','))).split(',').filter(Boolean);
const OUT = path.resolve(opt('out', '/tmp/anim')), GAME = path.resolve(opt('game', path.join(__dirname, '..'))), PAGES = path.resolve(GAME, '..'), STRIPS = !argv.includes('--no-strips');
const BASE = opt('base') ? JSON.parse(fs.readFileSync(opt('base'), 'utf8')) : null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(PAGES, p);
  fs.readFile(file.startsWith(PAGES) ? file : '', (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (file === path.join(GAME, 'index.html')) data = String(data).replace('dist/main.js', 'src/main.js');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
  });
});

/* ------------------------------------------------------------------ page side */
async function install() {
  const THREE = await import(new URL('vendor/three.module.js', location.href).href);
  const c = window.__test.ctx, D = () => c.api.dinos._dbg, V = () => new THREE.Vector3();
  const rowOf = (kind) => { const rows = D().list.filter((l) => l.kind === kind && l.rig.on); return kind === 'raptor' ? rows[rows.length - 1] : rows[0]; }; // not the raptor that leads the pack
  // The script of one kind: [label, what it is ('' | 'trick'), seconds, start]
  function script(kind, o) {
    const a = o.a, home = D().world && D().herd.home;
    const at = (d, turn) => { // a place d metres away, `turn` from the nose, that this animal may walk to
      for (let k = 0; k < 24; k++) { const y = a.yaw + turn + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, r = d * (k > 12 ? 0.6 : 1), x = a.x + Math.sin(y) * r, z = a.z + Math.cos(y) * r;
        const ok = kind === 'longneck' ? Math.hypot(x - 14, z + 205) < 17 : kind === 'spino' && home.id === 1 ? true : D().dry(home, x, z);
        if (ok) return [x, z]; }
      return [a.x + Math.sin(a.yaw + turn) * d, a.z + Math.cos(a.yaw + turn) * d];
    };
    const go = (name, sec, d, turn) => () => { const [x, z] = at(d, turn); o.force(name, sec + 6, x, z); };
    const st = (name, sec) => () => o.force(name, sec + 6);
    if (kind === 'flyer') return [['orbit', '', 4, () => o.force('orbit')], ['hover', '', 5, () => o.force('hover')], ['orbit', '', 3, () => o.force('orbit')], ['skim', '', 5, () => o.force('skim')], ['orbit', '', 2, () => o.force('orbit')], ['dive', 'trick', 4, () => o.force('dive')], ['orbit', '', 2, () => o.force('orbit')], ['loop', 'trick', 4, () => o.force('loop')], ['orbit', '', 2, () => o.force('orbit')]];
    const idle = kind === 'longneck' || kind === 'rex' || kind === 'spino' ? 'look' : 'idle';
    const s = [[idle, '', 2.5, st(idle, 2.5)], ['walk', '', 6, go('walk', 6, kind === 'longneck' ? 9 : 14, 0)], [idle, '', 3, st(idle, 3)], ['walk-turn', '', 6, go('walk', 6, kind === 'longneck' ? 9 : 10, Math.PI * 0.85)], [idle, '', 2.5, st(idle, 2.5)]];
    const tricks = { longneck: [['drink', ''], ['rear', 'trick'], ['song', 'trick']], runner: [['graze', ''], ['preen', ''], ['strut', 'trick'], ['rest', '']], horn: [['graze', ''], ['paw', 'trick'], ['bellow', 'trick'], ['rest', '']], plate: [['graze', ''], ['swish', 'trick'], ['shiver', 'trick'], ['rest', '']], rex: [['roar', 'trick'], ['sniff', 'trick'], ['stomp', 'trick']], spino: [['bellow', 'trick'], ['dip', 'trick'], ['hiss', 'trick']], raptor: [['sniff', ''], ['screech', 'trick'], ['preen', ''], ['rest', '']] }[kind];
    for (const [n, tag] of tricks) { const sec = tag ? 2.2 : 3; s.push([n, tag, sec, st(n, sec)], [idle, '', 2, st(idle, 2)]); } // back to idle in the middle of a trick: that cut must blend too
    if (kind === 'runner' || kind === 'raptor') s.push(['flee', 'trick', 2.5, go('flee', 2.5, 12, 0.5)], [idle, '', 2.5, st(idle, 2.5)]);
    return s;
  }
  /** Plays the script. want = set of frame numbers to hand to draw(frame, info). Returns the numbers. */
  function play(kind, want, draw) {
    c.api.dinos.reseed(c.seed);
    const l = rowOf(kind); if (!l) throw new Error(kind + ' is not on this landing');
    const o = l.o, rig = l.rig, B = rig.B, legs = o.legs, dt = 1 / 60;
    const names = Object.keys(B), prev = names.map((n) => B[n].quaternion.clone());
    const feet = legs ? legs.L.map((q) => ({ q, was: false, heel: V(), toe: V(), drift: 0, last: null, down: 0, strides: [] })) : [];
    const h = V(), tm = V(), hip = rig.rest.BLUp ? rig.rest.BLUp.y * rig.s : 0;
    const out = { kind, change: { v: 0 }, steady: { v: 0 }, trick: { v: 0 }, stances: [], walk: null, turn: { deg: 0, steps: 0, speed: 0 }, marks: {} };
    const walk = { t: 0, dist: 0, downs: 0, reach: 0, sx: 0, strides: [] };
    let f = 0, t = c.time || 0, seg = null, last = '', px = 0, pz = 0, pyaw = 0;
    for (const q of feet) { q.was = false; }
    for (const [label, tag, secs, start] of script(kind, o)) {
      seg = { label, tag, from: last }; last = label; start();
      if (!(label in out.marks)) out.marks[label] = f;
      for (let i = 0; i < Math.round(secs * 60); i++, f++) {
        t += dt; const x0 = o.a ? o.a.x : 0, z0 = o.a ? o.a.z : 0, y0 = o.a ? o.a.yaw : 0;
        o.step(dt, t); l.node.updateMatrixWorld(true);
        const trick = seg.tag === 'trick' || /startle|snap|pounce/.test(String(o.state || ''));
        let top = 0, bone = '';
        for (let k = 0; k < names.length; k++) { const q = B[names[k]].quaternion, w = prev[k].angleTo(q) / dt; if (w > top) { top = w; bone = names[k]; } prev[k].copy(q); }
        if (f > 1) { const b = trick ? out.trick : i < 90 && seg.from ? out.change : out.steady; if (top > b.v) Object.assign(b, { v: top, bone, from: seg.from, to: label, frame: f, state: o.state }); }
        const moved = o.a ? Math.hypot(o.a.x - x0, o.a.z - z0) : 0, turned = o.a ? Math.atan2(Math.sin(o.a.yaw - y0), Math.cos(o.a.yaw - y0)) : 0;
        const walking = legs && label.startsWith('walk') && i > 90 && moved / dt > 0.3;
        if (walking) { walk.t += dt; walk.dist += moved; }
        const slow = legs && Math.abs(moved / dt) < 0.25 && Math.abs(turned / dt) > 0.15;
        if (slow) out.turn.deg += Math.abs(turned) * 180 / Math.PI;
        for (const F of feet) {
          const q = F.q, down = !q.swing && !q.hold && !legs.air && q.lift < 0.02;
          h.set(0, -q.sole, 0).applyMatrix4(q.ft.matrixWorld); tm.set(0, -q.sole, q.toe).applyMatrix4(q.ft.matrixWorld);
          if (walking) walk.reach = Math.max(walk.reach, q.reach);
          if (down && F.was) F.drift += Math.min(Math.hypot(h.x - F.heel.x, h.z - F.heel.z), Math.hypot(tm.x - F.toe.x, tm.z - F.toe.z));
          if (down && !F.was && f > 1) { F.drift = 0; F.down = f; // touch down
            if (walking) { walk.downs++; if (F.last) walk.strides.push(Math.hypot(q.pos.x - F.last.x, q.pos.z - F.last.z)); F.last = { x: q.pos.x, z: q.pos.z }; }
            if (slow) out.turn.steps++; }
          if (!down && F.was && f - F.down > 6) out.stances.push({ cm: F.drift * 100, leg: q.n, seg: label, frame: f });
          if (!walking) F.last = null;
          F.was = down; F.heel.copy(h); F.toe.copy(tm);
        }
        if (want && want.has(f)) draw({ f, label, from: seg.from, state: o.state, top, bone, o, l });
      }
    }
    const s = out.stances.map((e) => e.cm).sort((a, b) => a - b), worst = out.stances.reduce((w, e) => (e.cm > (w ? w.cm : -1) ? e : w), null);
    out.slide = legs ? { max: worst ? worst.cm : 0, p95: s.length ? s[Math.floor((s.length - 1) * 0.95)] : 0, median: s.length ? s[s.length >> 1] : 0, stances: s.length, where: worst ? `${worst.seg} ${worst.leg} f${worst.frame}` : '' } : null;
    if (legs && walk.t > 0.5) { const st = walk.strides.slice().sort((a, b) => a - b), m = st.length ? st[st.length >> 1] : 0; out.walk = { speed: walk.dist / walk.t, stepsPerLeg: walk.downs / walk.t / legs.L.length, stride: m, strideOverHip: hip ? m / hip : 0, reach: walk.reach }; }
    delete out.stances; out.frames = f;
    return out;
  }
  /* ---------- pictures: the one animal from the side on a plain ground with 1 m lines ---------- */
  const W = 400, H = 300;
  function strip(kind, frames, title) {
    const sheet = document.createElement('canvas'); sheet.width = W * 4; sheet.height = H * 3; const g = sheet.getContext('2d');
    const r = c.renderer, cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 500), oldSize = r.getSize(new THREE.Vector2()), oldPr = r.getPixelRatio(), oldTone = r.toneMapping, oldBg = c.scene.background, oldFog = c.scene.fog;
    const hidden = [], l = rowOf(kind), group = c.api.dinos.group;
    for (const q of c.scene.children) if (q !== group && !q.isLight && q.visible) { q.visible = false; hidden.push(q); }
    for (const q of D().list) if (q !== l && q.node.visible) { q.node.visible = false; hidden.push(q.node); }
    const sun = new THREE.DirectionalLight(0xffffff, 1.6), sky = new THREE.HemisphereLight(0xcfd8ff, 0x605040, 1.4); c.scene.add(sun, sky);
    const patch = new THREE.Group(); c.scene.add(patch);
    r.setPixelRatio(1); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; c.scene.background = new THREE.Color(0x9fb3c8); c.scene.fog = null;
    const air = !l.o.a, mid = V(); let fixed = null, size = 0, n = 0;
    const lay = (x0, z0, rad) => { // ground lines that follow groundY, so feet meet them
      const pts = [], Y = window.__groundY, y = (x, z) => Y(x, z) ?? Y(x0, z0) ?? 0, a = Math.floor(x0 - rad), b = Math.floor(z0 - rad), m = Math.ceil(rad * 2);
      for (let i = 0; i <= m; i++) for (let k = 0; k < m; k++) pts.push(a + i, y(a + i, b + k), b + k, a + i, y(a + i, b + k + 1), b + k + 1, a + k, y(a + k, b + i), b + i, a + k + 1, y(a + k + 1, b + i), b + i);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); patch.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x2c3a1c })));
    };
    const want = new Set(frames);
    try {
      play(kind, want, (info) => {
        const o = info.o, rig = info.l.rig; rig.c.setLight?.(false, true); group.updateMatrixWorld(true);
        const box = rig.c.mesh.geometry.boundingBox || (rig.c.mesh.geometry.computeBoundingBox(), rig.c.mesh.geometry.boundingBox);
        if (!size) size = Math.max(box.max.z - box.min.z, (box.max.y - box.min.y) * 1.5, air ? box.max.x - box.min.x : 0) * rig.s;
        if (air) mid.copy(o.pos); else mid.set(o.a.x, o.a.y + (box.max.y * rig.s) * 0.45, o.a.z);
        if (!fixed) { const yaw = air ? 0 : o.a.yaw; fixed = new THREE.Vector3(Math.cos(yaw), 0.16, -Math.sin(yaw)).normalize(); if (!air) lay(o.a.x, o.a.z, Math.min(16, size + 7)); } // one view for the whole strip: the lines show the travel
        cam.position.copy(mid).addScaledVector(fixed, size * 1.45); cam.lookAt(mid); cam.updateMatrixWorld(); sun.position.copy(fixed).multiplyScalar(20).add(mid); sun.position.y += 25;
        r.setRenderTarget(null); r.render(c.scene, cam);
        const cx = (n % 4) * W, cy = Math.floor(n / 4) * H; n++; g.drawImage(r.domElement, cx, cy, W, H);
        g.fillStyle = '#000a'; g.fillRect(cx, cy, W, 18); g.fillStyle = '#fff'; g.font = '12px monospace';
        g.fillText(`${title} ${(info.f / 60).toFixed(2)}s ${info.from && info.from !== info.label ? info.from + '>' : ''}${info.label}:${info.state || ''} ${info.top.toFixed(0)}rad/s ${info.bone}`, cx + 4, cy + 13); g.strokeStyle = '#000'; g.strokeRect(cx, cy, W, H);
      });
    } finally {
      for (const q of patch.children) { q.geometry.dispose(); q.material.dispose(); } c.scene.remove(patch, sun, sky); for (const q of hidden) q.visible = true;
      c.scene.background = oldBg; c.scene.fog = oldFog; r.toneMapping = oldTone; r.setPixelRatio(oldPr); r.setSize(oldSize.x, oldSize.y, false);
    }
    return sheet.toDataURL('image/png');
  }
  window.__audit = { play: (k) => play(k), strip };
}

/* ------------------------------------------------------------------ run */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [], results = {}; let code = 0;
  try {
    const page = await (await browser.newContext({ viewport: { width: 475, height: 638 }, serviceWorkers: 'block' })).newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/${path.basename(GAME)}/index.html?tier=2&seed=1&bake`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => window.__test, null, { timeout: 60000 });
    await page.evaluate(async () => {
      await window.__test.ready; const c = window.__test.ctx; c.freeze();
      window.__groundY = (await import(new URL('src/layout.js', location.href).href)).groundY;
      c.config.set('kindsPerVisit', 8); c.config.set('dinoFun', 0); c.api.dinos.reseed(c.seed);
    });
    await page.evaluate(install);
    for (const kind of kinds) {
      try {
        const m = await page.evaluate((k) => window.__audit.play(k), kind); results[kind] = m;
        if (STRIPS) {
          const save = async (name, frames) => { const url = await page.evaluate(([k, f, t]) => window.__audit.strip(k, f, t), [kind, frames, kind]); fs.writeFileSync(path.join(OUT, `${kind}-${name}.png`), Buffer.from(url.split(',')[1], 'base64')); };
          const w = (m.marks.walk ?? m.marks.hover ?? 0) + 120; await save('walk', Array.from({ length: 12 }, (_, i) => w + i * 9)); // 0.15 s apart
          const x = Math.max(0, (m.change.frame ?? m.steady.frame ?? 60) - 16); await save('change', Array.from({ length: 12 }, (_, i) => x + i * 3)); // 0.05 s apart round the fastest change
        }
        console.log(line(m, BASE && BASE.kinds[kind]));
      } catch (e) { code = 1; results[kind] = { error: String(e.message || e) }; console.log(`${kind.padEnd(8)} FAILED: ${String(e.message || e).split('\n')[0]}`); }
      fs.writeFileSync(path.join(OUT, 'anim.json'), JSON.stringify({ game: GAME, when: new Date().toISOString(), kinds: results }, null, 1));
    }
  } finally { await browser.close(); server.close(); }
  if (errors.length) { code = 1; console.log('page errors:\n  ' + errors.slice(0, 8).join('\n  ')); }
  console.log('json and strips in ' + OUT);
  process.exit(code);
})().catch((e) => { console.error(e); process.exit(1); });

function line(m, old) {
  const n = (v, d = 1) => (v === undefined || v === null ? '-' : v.toFixed(d)), was = (get, d) => (old && !old.error && get(old) !== undefined ? n(get(old), d) + '->' : '');
  const bone = (b) => (b.bone ? `(${b.bone} ${b.from || ''}>${b.to})` : '');
  return `${m.kind.padEnd(8)} change ${was((o) => o.change.v)}${n(m.change.v)} ${bone(m.change)} | steady ${was((o) => o.steady.v)}${n(m.steady.v)} ${bone(m.steady)} | trick ${n(m.trick.v)}`
    + (m.slide ? ` | slide cm max ${was((o) => o.slide && o.slide.max)}${n(m.slide.max)} p95 ${n(m.slide.p95)} [${m.slide.where}]` : ' | no feet on ground')
    + (m.walk ? ` | walk ${n(m.walk.speed, 2)}m/s ${n(m.walk.stepsPerLeg, 2)}/s stride ${n(m.walk.stride, 2)}m (${n(m.walk.strideOverHip, 2)} hip) reach ${n(m.walk.reach, 2)}` : '')
    + (m.slide ? ` | turn ${n(m.turn.deg, 0)}deg ${m.turn.steps} steps` : '');
}
