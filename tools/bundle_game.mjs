#!/usr/bin/env node
// Packs a game's modules into one small file per entry, so a phone asks for 2 files and not 30.
// Usage: node tools/bundle_game.mjs bow-skyward     (needs esbuild 0.28.2: npm i esbuild@0.28.2, or ESBUILD=<path to its package folder>)
// Reads pages/<game>/bundle.json: { "entries": ["main"], "world": [src names whose change must rebuild saved shapes; optional] }
// Optional "lazy": ["fly"]: src/fly/fly.js becomes its own file dist/fly.js, fetched by main only when the player asks for it. It holds src/fly/ and
//   what it takes from another lazy folder, nothing else: what it imports from outside (three, config ...) is the copy inside dist/main.js, handed over in globalThis.__sky, which
//   src/<name>share.js fills (written here while packing). main imports that file first: see flyFile in bow-skyward/src/main.js.
// Writes pages/<game>/dist/*.js and dist/source.txt (hash of src + vendor). tools/check_pwa.py goes red when source.txt is out of date.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const game = process.argv[2];
if (!game) { console.error('usage: node tools/bundle_game.mjs <game>'); process.exit(2); }
const esbuild = createRequire(import.meta.url)(process.env.ESBUILD ? resolve(process.env.ESBUILD) : 'esbuild');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'pages', game), out = join(root, 'dist');
const cfg = JSON.parse(readFileSync(join(root, 'bundle.json'), 'utf8'));
const hash = (files) => { const h = createHash('sha256'); for (const f of files) { h.update(f + '\0'); h.update(readFileSync(join(root, f))); h.update('\0'); } return h.digest('hex').slice(0, 16); };
const list = (dir) => readdirSync(join(root, dir), { recursive: true }).map((f) => dir + '/' + f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));
const world = hash([...(cfg.world || []).map((f) => `src/${f}.js`), ...list('vendor')].sort());
mkdirSync(out, { recursive: true });
const common = {
  outdir: out, bundle: true, minify: true, format: 'esm', target: 'es2022',
  legalComments: 'none', banner: { js: '// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.' },
  define: { __WORLD_HASH__: JSON.stringify(world) }, logLevel: 'info',
};
const lazy = cfg.lazy || [], shared = {};
for (const name of lazy) {
  const dir = join(root, 'src', name), names = new Set(), own = [dir, ...lazy.filter((l) => l !== name).map((l) => join(root, 'src', l))]; // main holds nothing of another lazy folder: such a file is packed in here too
  await esbuild.build({ ...common, entryPoints: { [name]: join(dir, name + '.js') }, plugins: [{ name: 'borrow', setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      if (a.kind === 'entry-point' || a.namespace === 'borrow') return;
      if (!a.path.startsWith('.')) return { errors: [{ text: `write "${a.path}" as a relative path` }] };
      const file = resolve(a.resolveDir, a.path); if (own.some((d) => !relative(d, file).startsWith('..'))) return;
      const id = relative(root, file).replaceAll('\\', '/').replace(/\.js$/, ''); readFileSync(file); names.add(id); return { path: id, namespace: 'borrow' };
    });
    // getters: a value main changes later is seen here too
    b.onLoad({ filter: /.*/, namespace: 'borrow' }, (a) => ({ loader: 'js', contents: `const m = globalThis.__sky[${JSON.stringify(a.path)}]; if (!m) throw new Error('not shared: ${a.path}'); exports.__esModule = true; for (const k of Object.keys(m)) Object.defineProperty(exports, k, { enumerable: true, get: () => m[k] });` }));
  } }] });
  shared[name] = [...names].sort();
  console.log(`  ${name}.js borrows: ${shared[name].join(', ')}`);
}
await esbuild.build({ ...common, entryPoints: cfg.entries.map((e) => join(root, 'src', e + '.js')), plugins: lazy.map((name) => ({ name: 'share-' + name, setup(b) {
  b.onLoad({ filter: new RegExp(`[\\\\/]src[\\\\/]${name}share\\.js$`) }, () => ({ loader: 'js', resolveDir: root,
    contents: shared[name].map((id, i) => `import * as m${i} from ${JSON.stringify('./' + id + '.js')};`).join('\n') + `\nglobalThis.__sky = Object.assign(globalThis.__sky || {}, { ${shared[name].map((id, i) => `${JSON.stringify(id)}: m${i}`).join(', ')} });` }));
} })) });
// import(variable) cannot be packed: it would ask for a file that is not there. Write such imports out in full.
// The one exception is the lazy file itself, always written import(globalThis.__skyLazy).
const packed = (e) => { const t = readFileSync(join(out, e + '.js'), 'utf8'); return lazy.length ? t.replaceAll('import(globalThis.__skyLazy)', '') : t; };
if ([...cfg.entries, ...lazy].some((e) => /\bimport\([^)"'`]/.test(packed(e)))) { console.error('FAIL: an import(variable) is left in dist/'); process.exit(1); }
writeFileSync(join(out, 'source.txt'), hash([...list('src'), ...list('vendor')].sort()) + '\n');
