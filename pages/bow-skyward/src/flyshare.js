// What dist/fly.js borrows from dist/main.js, so both use the same three, the same config, the same saved shapes (owner: E engine).
// tools/bundle_game.mjs fills this file while packing: globalThis.__sky = { 'src/config': the module, ... }, one line for every
// file outside src/fly/ that a file in src/fly/ imports. Unpacked the browser shares modules by itself and never asks for this file.
export {};
