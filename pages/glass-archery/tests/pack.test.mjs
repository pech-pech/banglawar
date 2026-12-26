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
  for (const n of ['ui', ...listed]) assert.ok(m.includes(`${n}: () => import('./${n}.js')`), n);
});
test('the page loads the pack only, and every offline file exists', () => {
  const html = read('index.html');
  assert.match(html, /<script type="module" src="dist\/main\.js">/);
  assert.doesNotMatch(html, /importmap/);
  for (const [, f] of read('sw.js').matchAll(/'\.\/([^']+)'/g)) assert.ok(existsSync(path.join(ROOT, f)), f);
});
