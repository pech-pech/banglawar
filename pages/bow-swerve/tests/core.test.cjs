// Swerve core check. node tests/core.test.cjs
// Serves pages/ and a virtual harness page: real core.js (+ settings.js and base.css if present) with a stub game.
'use strict';
const path = require('path');
const fs = require('fs');
const http = require('http');
const vm = require('vm');
const { chromium } = require('playwright');

const GAME = path.resolve(__dirname, '..');
const PAGES = path.resolve(GAME, '..');
const HARNESS = '/bow-swerve/__core-test.html';
const has = (f) => fs.existsSync(path.join(GAME, f));

let fails = 0;
const ok = (c, name, extra) => {
  console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' ' + extra : ''));
  if (!c) fails++;
};

function stubGame() {
  const log = window.__log = [];
  const rec = (e) => log.push(e);
  window.BOW.registerGame({
    id: 'bow-swerve', name: 'Swerve', view: 'High tilted field', blurb: 'Stub game.', how: ['one', 'two', 'three'],
    tweaks: [{ key: 'gain', label: 'Pull gain', min: 1, max: 3, step: 0.05, def: 2 }],
    perks: ['echo', 'bodkin', 'tight', 'call', 'late', 'ladder', 'closer', 'gold'].map((id) => ({ id, name: id, desc: 'perk ' + id, max: 1 })),
    par: (stage) => [8.3, 6.8, 6.7, 6.9, 6.9, 6.7][stage - 1] || 6.7,
    stage(ctx) { rec({ k: 'stage', stage: ctx.stage, lab: ctx.lab, r: ctx.rng() }); },
    frame(dt, ctx) { ctx.g.fillStyle = window.BOW.pal.grass; ctx.g.fillRect(0, 0, ctx.W, ctx.H); },
    down(x, y, ctx, t) { rec({ k: 'down', t }); },
    move(x, y, ctx, t) { rec({ k: 'move', t }); },
    up(x, y, ctx, t) { rec({ k: 'up', t }); },
    cancel() { rec({ k: 'cancel' }); },
    labReset() { rec({ k: 'labReset' }); },
    stop() {}
  });
}

function harness() {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">' +
    (has('css/base.css') ? '<link rel="stylesheet" href="css/base.css">' : '') +
    '</head><body><div id="app"><div id="hud"></div><div id="stage"><canvas id="cv"></canvas></div></div>' +
    '<div id="menu"></div><div id="perk"></div><div id="end"></div><script src="js/core.js"></script>' +
    (has('js/settings.js') ? '<script src="js/settings.js"></script>' : '') +
    '<script>(' + stubGame + ')();BOW.boot();</script></body></html>';
}

(async () => {
  const src = fs.readFileSync(path.join(GAME, 'js/core.js'), 'utf8');
  new vm.Script(src);
  ok(!/Math\s*\.\s*random/.test(src), 'no Math.random in core.js');

  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === HARNESS) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(harness()); }
    const file = path.join(PAGES, path.normalize(url));
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      const type = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }[path.extname(file)] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': type });
      res.end(data);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}${HARNESS}`;
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 344, height: 882 }, hasTouch: true });
    const page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text() + ' ' + (m.location().url || '')); });
    page.on('pageerror', (e) => errors.push(e.stack || e.message));
    const ev = (f, a) => page.evaluate(f, a);
    const state = () => ev(() => window.BOW.state());
    const vis = (s) => page.locator(s).first().isVisible();
    const size = (s) => page.locator(s).first().boundingBox();
    const fast = (n) => ev((n) => window.__test.fast(n), n);
    const last = (k) => ev((k) => window.__log.filter((e) => e.k === k).pop(), k);
    const hudFits = () => ev(() => {
      const h = document.getElementById('hud');
      const out = [...h.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > 344.5 || r.left < -0.5); });
      const small = [...h.querySelectorAll('*')].filter((e) => e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12);
      return h.scrollWidth <= 344 && !out.length && !small.length;
    });
    const fresh = async () => {
      await page.goto(url);
      await page.waitForFunction(() => window.__test && window.__test.ready);
    };

    await fresh();
    await ev(() => localStorage.clear());
    ok(await state() === 'menu' && await vis('#play') && await vis('#lab-btn') && await vis('#seed') && await vis('#settings-btn'), 'menu');
    ok((await page.textContent('#menu h1')) === 'Swerve', 'menu title');
    ok((await size('#lab-btn')).height >= 56, 'lab button height');
    await page.click('#how-btn');
    ok(await state() === 'how' && await vis('#how'), 'how to play');
    await page.click('#how-btn');
    const states = await ev(() => window.__test.states());
    ok(states.join() === 'menu,how,settings,play,aim,flight,perk,end,lab', '__test states', states.join());

    // play, HUD, quota, rng
    await page.fill('#seed', '42');
    await page.click('#play');
    let c = await ev(() => { const c = window.BOW.ctx; return { q: c.quota, a: c.arrows, lab: c.lab, seed: c.seed }; });
    ok(await state() === 'play' && c.q === 25 && c.a === 5 && c.lab === false && c.seed === 42, 'play: stage 1 quota 25, 5 arrows', JSON.stringify(c));
    ok(await hudFits() && !(await vis('#lab-stage')), 'run HUD fits 344');
    const quotas = await ev(() => { const out = []; for (let s = 1; s <= 12; s++) out.push(Math.ceil(5 * window.BOW.game.par(s) * (0.6 + 0.06 * (s - 1)) - 1e-9)); return out.join(); });
    ok(quotas === '25,23,25,27,29,31,33,35,37,39,41,43', 'quota list', quotas);
    const r1 = (await last('stage')).r;
    await ev(() => window.BOW.startRun(42));
    ok((await last('stage')).r === r1, 'same seed same stage rng');

    // pointer: timestamps, single pointer, cancel
    const pt = await ev(() => {
      const cv = document.getElementById('cv'), n = window.__log.length;
      const send = (type, id) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: 100, clientY: 400, bubbles: true, cancelable: true }));
      send('pointerdown', 7); send('pointerdown', 8); send('pointermove', 8); send('pointermove', 7); send('pointerup', 8); send('pointercancel', 7);
      return window.__log.slice(n);
    });
    ok(pt.map((e) => e.k).join() === 'down,move,cancel' && pt[0].t > 0 && pt[1].t >= pt[0].t, 'pointer: time passed, second finger ignored, cancel not up', JSON.stringify(pt));
    await page.mouse.move(170, 500); await page.mouse.down(); await page.mouse.move(170, 560); await page.mouse.up();
    ok((await last('up')).t > 0, 'up carries time');

    // fire / shot ids, refund
    const f = await ev(() => {
      const c = window.BOW.ctx, o = {};
      const a = c.fire(), b = c.fire();
      o.ids = a > 0 && b > a;
      c.shot(b, 7, { n: 'b' }); o.s1 = c.score;
      c.shot(b, 7); c.shot(9999, 7); c.shot(undefined, 7); o.s2 = c.score;
      c.shot(a, 3); o.s3 = c.score; o.total = c.total; o.arrows = c.arrows;
      c.refund(1); o.ref = c.arrows;
      o.tooMany = c.fire(20);
      o.best = window.BOW.save.get().best;
      window.BOW.save.set({ calib: 8 }); window.BOW.save.set({ best: 1 });
      o.calib = window.BOW.save.get().calib; o.best2 = window.BOW.save.get().best;
      return o;
    });
    ok(f.ids && f.s1 === 7 && f.s2 === 7 && f.s3 === 10 && f.total === 10 && f.arrows === 3, 'fire/shot id match, repeat and unknown ignored', JSON.stringify(f));
    ok(f.ref === 4 && f.tooMany === 0 && f.best === 10 && f.best2 === 10 && f.calib === 8, 'refund, save keeps best and calib');

    // watchdog, then refund during the end delay keeps the stage alive
    await ev(() => window.BOW.startRun(42));
    await ev(() => { window.__id = window.BOW.ctx.fire(); });
    await fast(380);
    const wd = await ev(() => { const s = window.BOW.shots.slice(-1)[0]; window.BOW.ctx.shot(window.__id, 9); return { pts: s && s.pts, wd: s && s.info.watchdog, score: window.BOW.ctx.score }; });
    ok(wd.pts === 0 && wd.wd === true && wd.score === 0, 'watchdog scores 0, late shot ignored');
    await ev(() => { const c = window.BOW.ctx; while (c.arrows) c.shot(c.fire(), 0); });
    await fast(10);
    await ev(() => window.BOW.ctx.refund(1));
    await fast(90);
    ok(await state() === 'play' && await ev(() => window.BOW.ctx.arrows === 1 && window.BOW.ctx.fire() > 0), 'refund in end delay keeps the stage');

    // real stage clear -> perk pick -> stage 2; miss -> end
    await ev(() => window.BOW.startRun(42));
    await ev(() => { const c = window.BOW.ctx; while (c.arrows) c.shot(c.fire(), 10); });
    await fast(60);
    ok(await state() === 'perk' && await page.locator('#perk [data-perk]').count() === 3, 'perk offers 3');
    const offers = () => ev(() => [...document.querySelectorAll('#perk [data-perk]')].map((b) => b.dataset.perk).join());
    const o1 = await offers();
    await page.locator('#perk [data-perk]').first().click();
    c = await ev(() => ({ s: window.BOW.ctx.stage, q: window.BOW.ctx.quota }));
    ok(await state() === 'play' && c.s === 2 && c.q === 23, 'stage 2 quota 23');
    await ev(() => { window.BOW.startRun(42); const c = window.BOW.ctx; while (c.arrows) c.shot(c.fire(), 10); });
    await fast(60);
    ok(await offers() === o1, 'same seed same offers', o1);
    await ev(() => { window.BOW.startRun(42); const c = window.BOW.ctx; while (c.arrows) c.shot(c.fire(), 0); });
    await fast(60);
    ok(await state() === 'end' && await vis('#end-report') && await vis('#retry'), 'missed quota -> end');
    // empty pool -> Continue
    await ev(() => window.__test.goto('play'));
    for (let i = 0; i < 9; i++) {
      await ev(() => window.__test.goto('perk'));
      await page.locator('#perk [data-perk]').first().click();
    }
    await ev(() => window.__test.goto('perk'));
    ok(await page.locator('#perk [data-perk]').count() === 0 && await vis('#perk button'), 'all perks taken -> Continue');
    await page.click('#perk button');
    ok(await state() === 'play' && await ev(() => window.BOW.ctx.stage === 11 && window.BOW.ctx.arrows === 6), 'runs past stage 6, quiver +1');

    for (const s of ['perk', 'end', 'aim', 'flight']) {
      await ev((n) => window.__test.goto(n), s);
      ok(await state() === (s === 'perk' || s === 'end' ? s : 'play'), '__test goto ' + s);
    }

    // lab
    await ev(() => window.__test.goto('menu'));
    const best0 = await ev(() => window.BOW.save.get().best);
    await page.click('#lab-btn');
    ok(await state() === 'lab' && await ev(() => window.BOW.ctx.lab === true && window.BOW.ctx.quota === 0), 'lab starts');
    ok(await vis('#lab-stage') && await vis('#gear') && !(await vis('#hud .h-score')), 'lab HUD');
    let sizes = true;
    for (const s of ['#lab-stage', '#lab-reset', '#lab-new', '#lab-exit']) { const b = await size(s); if (!b || b.width < 56 || b.height < 56) sizes = false; }
    ok(sizes && await hudFits(), 'lab controls >= 56 px and fit 344');
    await page.selectOption('#lab-stage', '5');
    const st = await last('stage');
    ok(st.stage === 5 && st.lab === true, 'lab stage select');
    await page.click('#lab-reset');
    ok(!!(await last('labReset')), 'lab reset');
    await page.click('#lab-new');
    const st2 = await last('stage');
    ok(st2.stage === 5 && st2.r !== st.r, 'lab new layout = new rng');
    await ev(() => { const c = window.BOW.ctx; for (let i = 0; i < 30; i++) c.shot(c.fire(), 10); });
    await fast(120);
    const lb = await ev(() => ({ a: window.BOW.ctx.arrows, n: window.BOW.shots.length, t: window.BOW.ctx.total, best: window.BOW.save.get().best }));
    ok(await state() === 'lab' && lb.a >= 1 && lb.n === 30 && lb.t === 300 && lb.best === best0, 'lab endless, logged, best untouched', JSON.stringify(lb));
    await page.click('#lab-exit');
    ok(await state() === 'menu' && await ev(() => window.BOW.ctx === null), 'lab exit');
    await ev(() => window.__test.goto('lab'));
    ok(await state() === 'lab' && await ev(() => window.BOW.ctx.stage === 3), 'goto lab = stage 3');

    // gear -> settings, DEV badge
    if (has('js/settings.js')) {
      await page.click('#gear');
      ok(await state() === 'settings' && await ev(() => window.BOW.ctx.paused && window.BOW.ctx.fire() === 0), 'gear opens settings, fire refused');
      await ev(() => window.BOW.settings.close());
      ok(await state() === 'lab' && !(await vis('#dev')), 'settings closed, no DEV');
      await ev(() => window.BOW.settings.set('gain', 2.5));
      await fast(2);
      ok(await vis('#dev') && await hudFits(), 'DEV badge');
      await ev(() => window.__test.goto('play'));
      ok(await vis('#dev') && await hudFits(), 'DEV badge in run HUD fits');
      await ev(() => window.BOW.settings.set('quotaMul', 1));
      await ev(() => window.__test.goto('play'));
      ok(await ev(() => window.BOW.ctx.quota === 42), 'quota follows tweak');
      await ev(() => window.BOW.settings.resetAll());
    } else console.log('NOTE settings.js missing: gear/DEV checks skipped');

    ok(errors.length === 0, 'no console errors', errors.join(' | '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(fails ? fails + ' FAILED' : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
