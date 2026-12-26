#!/usr/bin/env node
// Packs a game's modules into one small file per entry, so a phone asks for 2 files and not 30.
// Usage: node tools/bundle_game.mjs bow-skyward     (needs esbuild 0.28.2: npm i esbuild@0.28.2, or ESBUILD=<path to its package folder>)
// Reads pages/<game>/bundle.json: { "entries": ["main"], "world": [src names whose change must rebuild saved shapes; optional] }
// Writes pages/<game>/dist/*.js and dist/source.txt (hash of src + vendor). tools/check_pwa.py goes red when source.txt is out of date.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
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
await esbuild.build({
  entryPoints: cfg.entries.map((e) => join(root, 'src', e + '.js')), outdir: out, bundle: true, minify: true, format: 'esm', target: 'es2022',
  legalComments: 'none', banner: { js: '// Packed by tools/bundle_game.mjs from src/ and vendor/ (three.js: MIT, see vendor/THREE-LICENSE). Do not edit.' },
  define: { __WORLD_HASH__: JSON.stringify(world) }, logLevel: 'info',
});
// import(variable) cannot be packed: it would ask for a file that is not there. Write such imports out in full.
if (cfg.entries.some((e) => /\bimport\([^)"'`]/.test(readFileSync(join(out, e + '.js'), 'utf8')))) { console.error('FAIL: an import(variable) is left in dist/'); process.exit(1); }
writeFileSync(join(out, 'source.txt'), hash([...list('src'), ...list('vendor')].sort()) + '\n');
