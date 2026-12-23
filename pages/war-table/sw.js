// PGS shared service worker (pgs-update-1). No fetch logic here: see ../_shared/CONTRACT-pwa-update.md
const BUILD = '__PGS_BUILD__';
importScripts('../_shared/sw-core.js?b=' + BUILD);
pgsServiceWorker({ game: 'war-table', build: BUILD, precache: ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './css/tokens.css', './css/base.css', './css/draft.css', './css/battle.css', './css/meta.css', './js/rng.js', './js/draft.js', './js/league.js', './js/cards.js', './js/lords.js', './js/lint.js', './js/bots.js', './js/battle.js', './js/run.js', './js/view.js', './js/config.js', './js/save.js', './js/unlocks.js', './js/report.js', './js/main.js', './ui/index.js', './ui/draft.js', './ui/battle.js', './ui/figures.js'], legacy: [] });
