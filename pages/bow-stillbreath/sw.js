// PGS shared service worker (pgs-update-1). No fetch logic here: see ../_shared/CONTRACT-pwa-update.md
const BUILD = '__PGS_BUILD__';
importScripts('../_shared/sw-core.js?b=' + BUILD);
pgsServiceWorker({ game: 'bow-stillbreath', build: BUILD, precache: ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './css/base.css', './js/core.js', './js/settings.js', './js/game-c-draw.js', './js/game-c.js'], legacy: [] });
