// PGS shared service worker (pgs-update-1). No fetch logic here: see ../_shared/CONTRACT-pwa-update.md
const BUILD = '__PGS_BUILD__';
importScripts('../_shared/sw-core.js?b=' + BUILD);
pgsServiceWorker({ game: 'free-kick', build: BUILD, cacheFirst: true, precache: ['./', './index.html', './manifest.webmanifest', './css/ui.css', './css/hud.css', './css/controls.css', './css/more.css', './css/moves.css', './css/career.css', './css/trees.css', './css/drills.css', './css/life.css', './css/rank.css', './css/rankup.css', './css/tweak.css', './dist/main.js', './icon-192.png', './icon-512.png', './icon-maskable-512.png'], legacy: [] });
