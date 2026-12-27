// Projectile looks (CONTRACT "SLICE 6"), the parts node can read.   node --test tests/looks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
/** Source without comments, so a note about Math.random is not a use of it. */
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
const list = () => import('../src/look-list.js');
// M's words, in M's order: "Swarm of wasps, fire arrow, stream of water, string of butterflies, snowflake"
const FIVE = ['wasps', 'fire', 'water', 'butterflies', 'snowflake'];

test('LOOKS: order, names and colours; classic comes last and is outside the cycle', async () => {
  const { LOOKS, CYCLE } = await list();
  assert.deepEqual(LOOKS.map((l) => [l.id, l.name, l.color]), [
    ['wasps', 'Wasps', 0xffb01f], ['fire', 'Fire arrow', 0xff7a24], ['water', 'Water', 0x4fc3ff],
    ['butterflies', 'Butterflies', 0xff8fd0], ['snowflake', 'Snowflake', 0xbfeaff], ['classic', 'Classic arrow', 0x6ff2e0]]);
  assert.deepEqual([...CYCLE], FIVE);
});
test('nextLook goes through the five and wraps; classic or unknown -> wasps', async () => {
  const { nextLook } = await list();
  assert.deepEqual(FIVE.map(nextLook), [...FIVE.slice(1), 'wasps']);
  for (const id of ['classic', 'nope', '', undefined, null, 3]) assert.equal(nextLook(id), 'wasps', String(id));
});
test('cleanLook keeps a known id, else wasps', async () => {
  const { cleanLook } = await list();
  for (const id of [...FIVE, 'classic']) assert.equal(cleanLook(id), id);
  for (const id of ['nope', 'Wasps', '', undefined, null, 0, {}, '__proto__', 'toString']) assert.equal(cleanLook(id), 'wasps', String(id));
});
test('look-list.js is pure: no imports, no DOM, no storage', () => {
  assert.doesNotMatch(code('src/look-list.js'), /\bimport\b|\bdocument\b|\bwindow\b|localStorage/);
});
test('rules.js and run.js never import or mention looks', () => {
  for (const f of ['src/rules.js', 'src/run.js']) assert.doesNotMatch(read(f), /look/i, f);
});
test('src/looks.js names every look file by a literal import', () => {
  const s = code('src/looks.js');
  for (const id of FIVE) {
    assert.ok(existsSync(path.join(ROOT, `src/looks/${id}.js`)), `src/looks/${id}.js is there`);
    assert.match(s, new RegExp(`(import\\(\\s*|from\\s+)['"]\\./looks/${id}\\.js['"]`), id);
  }
});
test('every look file exports createLook', () => {
  for (const id of FIVE) assert.match(code(`src/looks/${id}.js`), /export\s+(function\s+createLook\b|const\s+createLook\b|\{[^}]*\bcreateLook\b)/, id);
});
test('looks are seeded: no Math.random or Date in src/looks/*.js, src/looks.js, src/look-kit.js', () => {
  const files = ['src/looks.js', 'src/look-kit.js', ...readdirSync(path.join(ROOT, 'src/looks')).filter((f) => f.endsWith('.js')).map((f) => 'src/looks/' + f)];
  assert.ok(files.length >= 7, 'look files are there: ' + files.join(' '));
  for (const f of files) assert.doesNotMatch(code(f), /Math\s*\.\s*random|\bDate\b/, f);
});
