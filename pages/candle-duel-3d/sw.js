// PGS shared service worker (pgs-update-1). No fetch logic here: see ../_shared/CONTRACT-pwa-update.md
const BUILD = '__PGS_BUILD__';
importScripts('../_shared/sw-core.js?b=' + BUILD);
// cacheFirst: the game code is packed (tools/bundle_game.mjs) and opens from the phone; a new build still replaces it.
pgsServiceWorker({ game: 'candle-duel-3d', build: BUILD, cacheFirst: true, precache: ['./dist/main.js', './css/base.css', './css/home.css', './css/hud.css', './css/sheet.css', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'], legacy: [] });
