/* War Table screens e2e: one full run by taps at both phone sizes, then every __test state.
 * Run: node pages/war-table/tests/screens.e2e.cjs
 * WT_URL (optional): use an already running server instead of the built-in one
 * (either the pages/ root or the war-table/ URL). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const PAGES = path.resolve(__dirname, '../..');
const VIEWPORTS = [{ width: 344, height: 882 }, { width: 475, height: 638 }];
const STATES = ['start', 'draft-first', 'draft-selected', 'draft-last', 'kingdom',
  'battle-mid', 'battle-end', 'result', 'end', 'settings'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml' };
const WAIT = 8000;

function serve() {
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (rel === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(PAGES, rel);
    if (!file.startsWith(PAGES + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function gameUrl(base) {
  if (/war-table/.test(base)) return /(\/|\.html|\?.*)$/.test(base) ? base : base + '/';
  return base.replace(/\/?$/, '/') + 'war-table/';
}

async function ready(page) {
  await page.waitForFunction(() => window.__test && window.__test.ready, null, { timeout: WAIT });
  await page.evaluate(async () => { await window.__test.ready; });
}

const shown = (page, sel) => page.locator(sel).first().waitFor({ state: 'visible', timeout: WAIT });
const hidden = (page, sel) => page.locator(sel).first().waitFor({ state: 'hidden', timeout: WAIT });
// The shell swallows a same-spot tap within 350 ms of a screen change, so pace like a thumb.
const tap = async (page, sel) => { await page.waitForTimeout(370); await page.locator(sel).first().tap({ timeout: WAIT }); };

async function cardCount(page, n, where) {
  await page.waitForFunction(
    (want) => document.querySelectorAll('#draft-cards .card[data-index]').length === want,
    n, { timeout: WAIT },
  ).catch(async () => {
    const got = await page.locator('#draft-cards .card[data-index]').count();
    assert.fail(`${where}: expected ${n} cards, got ${got}`);
  });
}

// Every card (and #take when shown) is fully on screen, not clipped or covered, with no scrolling.
async function assertInViewport(page, where) {
  const bad = await page.evaluate(() => {
    const out = [];
    const vw = innerWidth, vh = innerHeight;
    const scrollers = [document.scrollingElement, document.querySelector('#draft-cards')];
    for (let p = scrollers[1] && scrollers[1].parentElement; p; p = p.parentElement) scrollers.push(p);
    for (const s of scrollers) {
      if (s && (s.scrollTop > 1 || s.scrollLeft > 1)) out.push(`scrolled: ${s.tagName}.${s.className}`);
    }
    if (document.scrollingElement.scrollHeight > vh + 1) out.push('page scrolls down');
    if (document.scrollingElement.scrollWidth > vw + 1) out.push('page scrolls sideways');
    const els = [...document.querySelectorAll('#draft-cards .card[data-index]')];
    const take = document.querySelector('#take');
    if (take) els.push(take);
    for (const el of els) {
      const name = el.id || `card ${el.dataset.index}`;
      const r = el.getBoundingClientRect();
      if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) {
        out.push(`${name} outside viewport ${JSON.stringify([r.left, r.top, r.right, r.bottom].map(Math.round))}`);
        continue;
      }
      if (r.width < 44 || r.height < 44) out.push(`${name} tap target ${Math.round(r.width)}x${Math.round(r.height)}`);
      for (const y of [r.top + 4, r.top + r.height / 2, r.bottom - 4]) {
        const hit = document.elementFromPoint(r.left + r.width / 2, y);
        if (!hit || !el.contains(hit)) { out.push(`${name} clipped or covered at y=${Math.round(y)}`); break; }
      }
    }
    return out;
  });
  assert.deepEqual(bad, [], `${where}: layout`);
}

async function closeSheet(page) {
  const found = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('#overlay button')].filter((b) => b.id !== 'gear');
    const isClose = (b) => /close|back|done|×|✕/i.test(`${b.textContent} ${b.getAttribute('aria-label') || ''} ${b.className}`);
    const btn = buttons.find(isClose) || document.querySelector('#overlay .head button:not(#gear)');
    if (!btn) return false;
    btn.setAttribute('data-e2e-close', '');
    return true;
  });
  assert.ok(found, 'overlay has no close button');
  await tap(page, '#overlay [data-e2e-close]');
  await hidden(page, '#overlay');
}

async function sheets(page) {
  await tap(page, '#gear');
  await shown(page, '#overlay #save-preset');
  await shown(page, '#overlay #copy-report');
  await closeSheet(page);
  await tap(page, '#kingdom-strip');
  await shown(page, '#overlay');
  await closeSheet(page);
  await tap(page, '#rivals > * >> nth=0');
  await shown(page, '#overlay');
  await closeSheet(page);
}

async function draftRound(page, round, where) {
  for (let pick = 1; pick <= 6; pick++) {
    const n = 8 - pick;
    const at = `${where} round ${round} pick ${pick}`;
    await cardCount(page, n, at);
    await assertInViewport(page, at);
    const card = `#draft-cards .card[data-index="${(round + pick) % n}"]`;
    await tap(page, card);
    await shown(page, `${card}.sel`);
    await shown(page, '#take');
    await page.waitForTimeout(350); // TAKE ignores touches for its first 300 ms
    assert.equal(await page.locator('.card.sel').count(), 1, `${at}: one card selected`);
    await assertInViewport(page, `${at} (selected)`);
    if (pick === 1) {
      await page.waitForTimeout(400); // second tap counts only after 300 ms
      await tap(page, card);
    } else {
      await tap(page, '#take');
    }
    if (pick < 6) await cardCount(page, n - 1, `${at}: after take`);
  }
}

async function fullRun(page, where) {
  await shown(page, '[data-pgs-build]');
  await page.evaluate(() => { if (window.__test.seed) window.__test.seed(12345); });
  await tap(page, '#new-war');
  await cardCount(page, 7, `${where} new war`);
  await sheets(page);
  for (let round = 1; round <= 3; round++) {
    if (round === 2) { // autosave: reload and continue
      await cardCount(page, 7, `${where} round 2`);
      await page.reload();
      await ready(page);
      // the shell resumes a saved war directly; #continue only shows from the start screen
      if (await page.locator('#continue').count()) await tap(page, '#continue');
    }
    await draftRound(page, round, where);
    await shown(page, '#battle-skip');
    await tap(page, '#battle-skip');
    await shown(page, '#battle-next');
    await tap(page, '#battle-next');
    await shown(page, '#result-next');
    await tap(page, '#result-next');
  }
  await shown(page, '#same-seed');
  await shown(page, '#new-war');
  await tap(page, '#copy-report');
  await page.getByText(/copied/i).first().waitFor({ state: 'visible', timeout: WAIT });
  await tap(page, '#same-seed');
  await cardCount(page, 7, `${where} same seed`);
}

// A real touch held still past the long-press time, then released.
async function hold(page, sel) {
  await page.waitForTimeout(370);
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  const at = { x: box.x + box.width / 2, y: box.y + Math.min(box.height / 2, 50) };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

// Long press opens the info popup on an offer, a kingdom card and a rival line, and does nothing else.
async function longPresses(page, where) {
  await page.evaluate(async () => { await window.__test.goto('kingdom'); }); // pick 4, sheet open
  const state = () => page.evaluate(() => ({
    head: document.querySelector('.draft .head h1').textContent,
    cards: [...document.querySelectorAll('#draft-cards .card[data-index]')].map((c) => c.dataset.index),
    selected: document.querySelectorAll('.card.sel, #take').length,
    kingdom: document.querySelector('#kingdom-strip .ks-title b').textContent,
    openRules: document.querySelectorAll('.mini.open').length,
    sheet: !!document.querySelector('#overlay .kingdom') && document.querySelector('#overlay').checkVisibility(),
  }));
  const check = async (sel, what) => {
    const at = `${where} long press on ${what}`;
    const before = await state();
    await hold(page, sel);
    await shown(page, '#card-info').catch(() => assert.fail(`${at}: no popup`));
    assert.ok((await page.locator('#card-info .info-name').textContent()).trim(), `${at}: popup has no name`);
    await tap(page, '#card-info .info-close');
    await page.locator('#card-info').waitFor({ state: 'detached', timeout: WAIT });
    await page.waitForTimeout(400);
    assert.deepEqual(await state(), before, `${at}: something was selected, taken or opened`);
  };
  await shown(page, '#overlay .mini');
  await check('#overlay .mini', 'a kingdom card');
  await closeSheet(page);
  await check('#draft-cards .card[data-index="0"]', 'a draft offer');
  await check('#rivals .rival:has(.rv-tags) >> nth=0', 'a rival line');
}

async function allStates(page, where) {
  const states = await page.evaluate(async () => await window.__test.states());
  for (const name of STATES) assert.ok(states.includes(name), `${where}: __test.states() lacks ${name}`);
  for (const name of states) {
    await page.evaluate(async (s) => { await window.__test.goto(s); }, name);
    await page.waitForTimeout(400); // past the TAKE arm delay
    if (name === 'draft-first' || name === 'draft-selected') {
      await cardCount(page, 7, `${where} ${name}`);
      await assertInViewport(page, `${where} ${name}`);
    }
    const wide = await page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1);
    assert.ok(!wide, `${where} ${name}: sideways scroll`);
  }
}

async function main() {
  const server = process.env.WT_URL ? null : await serve();
  const url = gameUrl(process.env.WT_URL || `http://127.0.0.1:${server.address().port}/`);
  let browser;
  try {
    browser = await chromium.launch();
    for (const viewport of VIEWPORTS) {
      const where = `${viewport.width}x${viewport.height}`;
      const context = await browser.newContext({
        viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block',
      });
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin });
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error' && !/version\.json/.test(m.location().url || '')) errors.push(`${m.text()} ${m.location().url || ''}`); });
      page.on('pageerror', (e) => errors.push(String(e.stack || e)));
      try {
        await page.goto(url);
        await ready(page);
        await fullRun(page, where);
        await allStates(page, where);
        await longPresses(page, where);
      } catch (e) {
        if (errors.length) console.error(`console errors so far:\n${errors.join('\n')}`);
        throw e;
      }
      assert.deepEqual(errors, [], `${where}: console errors`);
      await context.close();
      console.log(`PASS ${where}`);
    }
  } finally {
    if (browser) await browser.close();
    if (server) server.close();
  }
}

main().catch((e) => { console.error('FAIL', e.message || e); process.exitCode = 1; });
