// PGS shared service worker (pgs-update-1). No fetch logic here: see ../_shared/CONTRACT-pwa-update.md
const BUILD = '__PGS_BUILD__';
importScripts('../_shared/sw-core.js?b=' + BUILD);
const SRC = ['layout', 'main', 'engine', 'config', 'play', 'camera', 'archer', 'targets', 'atmos', 'sky', 'clouds', 'terrain', 'flora', 'water', 'sculpt', 'dinoshapes', 'dinos', 'fx', 'post', 'audio', 'ui', 'save', 'hunt', 'weapons', 'armory', 'bake', 'bake-jobs', 'bake-worker'];
pgsServiceWorker({ game: 'bow-skyward', build: BUILD, precache: ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './css/ui.css', './vendor/three.module.js', './vendor/three.core.js'].concat(SRC.map((n) => './src/' + n + '.js')), legacy: [] });
