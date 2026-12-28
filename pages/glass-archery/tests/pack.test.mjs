// What the packed file (dist/main.js) needs from the sources. tools/check_pwa.py checks that the pack is fresh.   node --test tests/pack.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

test('main.js hands engine.js every THREE name it uses', () => {
  const have = /const THREE = \{([^}]*)\}/.exec(read('src/main.js'))[1].match(/\w+/g);
  const used = [...new Set([...read('src/engine.js').matchAll(/\bTHREE\.(\w+)/g)].map((m) => m[1]))];
  assert.deepEqual(used.filter((n) => !have.includes(n)), []);
});
test('main.js names every module and world file', () => {
  const m = read('src/main.js');
  for (const f of readdirSync(path.join(ROOT, 'src/world'))) assert.ok(m.includes(`'./world/${f}'`), f);
  const listed = [...m.matchAll(/\['(\w+)', '/g)].map((x) => x[1]).filter((n) => n !== 'world');
  for (const n of ['ui', ...listed]) assert.ok(m.includes(`${n}: () => import('./${{ barriers: 'barrier-view', map: 'minimap' }[n] || n}.js')`), n);
});
test('looks: the module loads right after bow, and every look file is reached by a literal import', () => {
  const m = read('src/main.js');
  const lists = m.slice(m.indexOf('const MODULES'), m.indexOf('const FILES'));
  const names = [...lists.matchAll(/\['(\w+)', '/g)].map((x) => x[1]);
  const bows = names.flatMap((n, k) => (n === 'bow' ? [names[k + 1]] : []));
  assert.ok(bows.length >= 3, 'three module lists');
  assert.deepEqual(bows, bows.map(() => 'looks'));
  assert.ok(m.includes("looks: () => import('./looks.js')"));
  const sw = read('src/looks.js');
  for (const f of readdirSync(path.join(ROOT, 'src/looks'))) assert.match(sw, new RegExp(`(import\\(\\s*|from\\s+)['"]\\./looks/${f.replace('.', '\\.')}['"]`), 'src/looks.js imports ' + f);
  const all = readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => read('src/' + f)).join('\n');
  for (const f of ['look-list', 'look-kit']) assert.match(all, new RegExp(`(import\\(\\s*|from\\s+)['"]\\./${f}\\.js['"]`), f + '.js is imported');
});
test('the page loads the pack only, and every offline file exists', () => {
  for (const [page, pack] of [['index.html', 'shell'], ['realm.html', 'main']]) {   // the shell on top, one world per realm
    const html = read(page);
    // realm.html adds the shell's build to the address by hand: the deploy stamps index.html only
    assert.match(html, page === 'realm.html' ? /import\('\.\/dist\/main\.js' \+ tag\)/ : new RegExp(`<script type="module" src="dist/${pack}\\.js">`), page);
    assert.doesNotMatch(html, /importmap/, page);
  }
  const offline = read('sw.js');
  for (const f of ['realm.html', 'dist/shell.js', 'dist/main.js', 'css/score.css']) assert.ok(offline.includes(`'./${f}'`), f);
  for (const [, f] of read('sw.js').matchAll(/'\.\/([^']+)'/g)) assert.ok(existsSync(path.join(ROOT, f)), f);
});
test('barriers: loaded right after cover, updated every frame after play, and every part is reached', () => {
  const m = read('src/main.js'), lists = m.slice(m.indexOf('const MODULES'), m.indexOf('const FILES'));
  const names = [...lists.matchAll(/\['(\w+)', '/g)].map((x) => x[1]);
  const after = names.flatMap((n, k) => (n === 'cover' ? [names[k + 1]] : []));
  assert.deepEqual(after, ['barriers', 'barriers', 'barriers']);
  const order = /const ORDER = \[([^\]]*)\]/.exec(read('src/engine.js'))[1].match(/\w+/g);
  assert.ok(order.indexOf('barriers') > order.indexOf('play'), 'the engine updates the barriers once play.js has set the clock');
  const all = readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => read('src/' + f)).join('\n');
  for (const f of readdirSync(path.join(ROOT, 'src')).filter((f) => /^barrier/.test(f))) assert.match(all, new RegExp(`(import\\(\\s*|from\\s+)['"]\\./${f.replace('.', '\\.')}['"]`), f + ' is imported');
});
