// Spell lab: one spell, one PNG filmstrip (row 1: flight, row 2: burst, row 3: preview tile).
// usage: flock /tmp/gl.lock timeout 120 node tests/spell-lab.cjs <id | /path/to/fake.js> out.png [weak]
// "weak" shows the wrong-hit burst (big=false). A path is served as src/spells/__lab.js (so import from '../gfx.js').
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const PAGES = path.resolve(__dirname, '../..');
const [id, out, weak] = process.argv.slice(2);
if (!id || !out) { console.error('usage: node tests/spell-lab.cjs <spellId> out.png [weak]'); process.exit(2); }
const isFile = id.endsWith('.js');
const modUrl = isFile ? './src/spells/__lab.js' : `./src/spells/${id}.js`;

const HTML = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><div id="flash" style="position:fixed;inset:0;opacity:0"></div><script type="module">
import * as THREE from './vendor/three.module.js';
import { createFx } from './src/fxkit.js';
(async () => {
  const spell = (await import('${modUrl}')).default;
  const W = 475, H = 638;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, W / H, 0.1, 100); camera.position.set(0, 2.2, 0);
  const bg = document.createElement('canvas'); bg.width = 475; bg.height = 638;
  { const g = bg.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#0d0820'); gr.addColorStop(.45, '#2b1b4a'); gr.addColorStop(.6, '#1a1233'); gr.addColorStop(1, '#07050f');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  scene.background = new THREE.CanvasTexture(bg); scene.background.colorSpace = THREE.SRGBColorSpace;
  const flat = (geo, c) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  // target wraith (about 3.2 tall) and the wand
  const sh = new THREE.Shape(); sh.moveTo(0, 1.6); sh.quadraticCurveTo(.6, 1.5, .5, .7); sh.lineTo(1.0, -.2); sh.lineTo(.7, -1.6); sh.lineTo(0, -1.2); sh.lineTo(-.7, -1.6); sh.lineTo(-1.0, -.2); sh.lineTo(-.5, .7); sh.quadraticCurveTo(-.6, 1.5, 0, 1.6);
  const wr = flat(new THREE.ShapeGeometry(sh), 0x0a0712); wr.position.set(0, 4.8, -16.3); scene.add(wr);
  const TIP = new THREE.Vector3(.9, 1.0, -2.6), TO = new THREE.Vector3(0, 5, -16), BUTT = new THREE.Vector3(1.3, -.1, -2.3);
  const wand = flat(new THREE.CylinderGeometry(.012, .035, TIP.distanceTo(BUTT), 8), 0x6b4a2e);
  wand.position.copy(TIP).add(BUTT).multiplyScalar(.5);
  wand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), TIP.clone().sub(BUTT).normalize()); scene.add(wand);
  let s = 12345; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const ctx = { rnd, fxRnd: rnd, reduced: false, cfg: { shake: 1 } };
  renderer.render(scene, camera);
  const baseCalls = renderer.info.render.calls;
  const kit = createFx(ctx, scene);
  const inst = spell.create(kit);
  let meshes = 0; inst.root.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) meshes++; });

  const film = document.createElement('canvas'); film.width = 1440; film.height = 483 + 240 + 165;
  const fg = film.getContext('2d'); fg.fillStyle = '#000'; fg.fillRect(0, 0, film.width, film.height);
  const label = (t, x, y) => { fg.font = '14px monospace'; fg.fillStyle = '#fff'; fg.fillText(t, x + 5, y + 16); };
  let peak = 0, calls = 0, tris = 0;
  const dt = 1 / 60, T = 0.6, G = 6;
  const vx = (TO.x - TIP.x) / T, vz = (TO.z - TIP.z) / T, vy = (TO.y - TIP.y) / T + G * T / 2;
  const fwd = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3();
  const flightShots = [.07, .2, .38, .55], burstShots = [.04, .12, .26, .45, .68, .95];
  scene.add(inst.root); inst.reset && inst.reset();
  let t = 0, fi = 0, bi = 0, hit = -1;
  const tv = TO.clone().project(camera), cx = (tv.x + 1) / 2 * W, cy = (1 - tv.y) / 2 * H;
  while (bi < burstShots.length) {
    t += dt;
    if (hit < 0) {
      const u = Math.min(t, T);
      const x = TIP.x + vx * u, y = TIP.y + vy * u - G * u * u / 2, z = TIP.z + vz * u;
      kit.k = Math.max(.16, Math.min(1, -z / 16));
      inst.root.position.set(x, y, z); inst.root.scale.setScalar(kit.k);
      inst.root.quaternion.setFromUnitVectors(fwd, dir.set(vx, vy - G * u, vz).normalize());
      inst.update(dt, t); inst.trail(x, y, z, dt, t);
      if (t >= T) { hit = t; scene.remove(inst.root); kit.k = 1; inst.burst(TO.x, TO.y, TO.z, ${weak !== 'weak'}); }
    } else inst.update(dt, t);
    kit.update(dt, t);
    peak = Math.max(peak, kit.count);
    renderer.render(scene, camera);
    calls = Math.max(calls, renderer.info.render.calls - baseCalls); tris = Math.max(tris, renderer.info.render.triangles);
    if (hit < 0 && fi < 4 && t >= flightShots[fi] - 1e-6) {
      fg.drawImage(renderer.domElement, 0, 0, W, H, fi * 360, 0, 360, 483); label('flight ' + t.toFixed(2) + 's', fi * 360, 0); fi++;
    }
    if (hit >= 0 && t - hit >= burstShots[bi] - 1e-6) {
      fg.drawImage(renderer.domElement, cx - 120, cy - 120, 240, 240, bi * 240, 483, 240, 240);
      const fl = document.getElementById('flash');
      if (+fl.style.opacity > 0) { fg.globalAlpha = +fl.style.opacity; fg.fillStyle = fl.style.backgroundColor; fg.fillRect(bi * 240, 483, 240, 240); fg.globalAlpha = 1; }
      label('burst +' + burstShots[bi] + 's n=' + kit.count, bi * 240, 483); bi++;
    }
  }
  for (let i = 0; i < 90; i++) { t += dt; inst.update(dt, t); kit.update(dt, t); }
  const left = kit.count;
  const pc = document.createElement('canvas'); pc.width = 240; pc.height = 165; const pg = pc.getContext('2d');
  const one = (tt) => { pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, 240, 165); pg.setTransform(1.7, 0, 0, 1.7, 0, 0); pg.save(); spell.preview(pg, 240 / 1.7, 165 / 1.7, tt); pg.restore(); };
  for (let i = 0; i < 6; i++) {
    const tt = i * .4 + .1; one(tt);
    fg.fillStyle = '#141026'; fg.fillRect(i * 240, 723, 239, 165); fg.drawImage(pc, i * 240, 723); label('preview ' + tt.toFixed(1), i * 240, 723);
  }
  const t0 = performance.now(); for (let i = 0; i < 200; i++) one(i * .017); pg.getImageData(0, 0, 1, 1);
  const previewMs = (performance.now() - t0) / 200;
  window.result = { png: film.toDataURL('image/png'), stats: { id: spell.id, name: spell.name, particlePeak: peak, particlesLeftAfter2s: left, drawCallsAdded: calls, triangles: tris, rootMeshes: meshes, previewMs: +previewMs.toFixed(3) } };
})().catch(e => { window.result = { fail: String(e && e.stack || e) }; });
</script>`;

const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/candle-duel-3d/__lab.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(HTML); }
  let f = path.join(PAGES, u);
  if (isFile && u === '/candle-duel-3d/src/spells/__lab.js') f = path.resolve(id);
  else if (!f.startsWith(PAGES + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(data);
  });
});

server.listen(0, '127.0.0.1', async () => {
  const errors = [];
  let browser, code = 1;
  try {
    browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'] });
    const page = await browser.newPage({ viewport: { width: 475, height: 638 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.status() + ' ' + r.url()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/candle-duel-3d/__lab.html`);
    await page.waitForFunction(() => window.result, null, { timeout: 90000 }).catch(e => errors.push(String(e)));
    const r = await page.evaluate(() => window.result || { fail: 'no result' });
    if (r.fail) errors.push(r.fail);
    else {
      fs.writeFileSync(out, Buffer.from(r.png.split(',')[1], 'base64'));
      console.log(JSON.stringify(r.stats));
      console.log('saved ' + out);
      code = 0;
    }
  } catch (e) { errors.push(String(e && e.stack || e)); }
  const real = errors.filter(e => !/GPU stall|GL Driver Message|favicon|Failed to load resource/.test(e));
  console.log(real.length ? 'ERRORS:\n' + real.slice(0, 12).join('\n') : 'errors: none');
  if (browser) await browser.close();
  server.close();
  process.exit(real.length ? 1 : code);
});
