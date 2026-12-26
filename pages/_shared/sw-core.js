// PGS shared service worker core (pgs-update-1). See CONTRACT-pwa-update.md section 2.
// Loaded by each game's sw.js via importScripts. Network first; cache is only an offline fallback.
// Opt-in cfg.cacheFirst: files of THIS build open from the phone, files of another build (?v=) go to the network.
(function (self) {
  'use strict';

  self.pgsServiceWorker = function pgsServiceWorker(cfg) {
    cfg = cfg || {};
    var game = String(cfg.game || 'game');
    var build = String(cfg.build || 'dev');
    var precache = Array.isArray(cfg.precache) ? cfg.precache : [];
    var legacy = Array.isArray(cfg.legacy) ? cfg.legacy : [];
    var PREFIX = 'pgs-' + game + '-';
    var CACHE = PREFIX + build;
    var FAST = cfg.cacheFirst === true && build.indexOf('__PGS') !== 0 && build !== 'dev'; // never on an unstamped copy
    var NAV_WAIT = 1500; // ms to wait for a fresh index.html before opening the saved one
    self.PGS_BUILD = build;

    // The same url the page asks for, so the page and the install share one download.
    function tagged(u) {
      return FAST && /\.(js|css|webmanifest)$/.test(u) ? u + '?v=' + build : u;
    }

    function scope() { return self.registration.scope; }
    function shared() { return new URL('../_shared/', scope()).href; }

    // Cache key for a navigation: scope + index.html, or the .html URL itself (no search/hash).
    function navKey(url) {
      var u = new URL(url);
      if (/\.html$/i.test(u.pathname)) return u.origin + u.pathname;
      return scope() + 'index.html';
    }

    // install: warm the cache; one bad file must not fail install.
    self.addEventListener('install', function (e) {
      e.waitUntil((function () {
        return caches.open(CACHE).then(function (c) {
          var urls = [scope() + 'index.html', shared() + 'update.js'].concat(precache);
          function add(u) {
            var t = tagged(u);
            return c.add(new Request(t, { cache: t === u ? 'reload' : 'default' }));
          }
          // cacheFirst: one by one in list order, so icons do not slow down the code the page is waiting for.
          if (FAST) return urls.reduce(function (p, u) { return p.then(function () { return add(u).catch(function () {}); }); }, Promise.resolve());
          return Promise.allSettled(urls.map(add));
        }).catch(function () {}).then(function () { return self.skipWaiting(); });
      })());
    });

    // activate: drop this game's old builds + declared legacy names. Never touch other games' caches.
    self.addEventListener('activate', function (e) {
      e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) {
          if (k.indexOf(PREFIX) === 0 && k !== CACHE) return true;
          return legacy.some(function (l) { return l && (k === l || k.indexOf(l) === 0); });
        }).map(function (k) { return caches.delete(k); }));
      }).catch(function () {}).then(function () { return self.clients.claim(); }));
    });

    // Offline fallback: this build's cache, then older caches of this game only.
    function fallback(req, key) {
      var opts = { ignoreSearch: true };
      return caches.open(CACHE).then(function (c) {
        return c.match(key || req, opts).then(function (m) {
          if (m) return m;
          if (key) return c.match(scope() + 'index.html', opts);
        });
      }).then(function (m) {
        if (m) return m;
        return caches.keys().then(function (keys) {
          var mine = keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; });
          var p = Promise.resolve(undefined);
          mine.forEach(function (k) {
            p = p.then(function (found) {
              if (found) return found;
              return caches.open(k).then(function (c) {
                return c.match(key || req, opts).then(function (x) {
                  return x || (key ? c.match(scope() + 'index.html', opts) : undefined);
                });
              });
            });
          });
          return p;
        });
      }).then(function (m) { return m || Response.error(); }, function () { return Response.error(); });
    }

    // cacheFirst games. Never mixes builds: a url tagged with another build is not answered from this cache.
    function fast(e, req, url, nav) {
      var key = nav ? navKey(req.url) : null;
      var v = url.searchParams.get('v');
      var other = !nav && v && v !== build;
      var saved = other ? Promise.resolve(undefined) : caches.open(CACHE).then(function (c) {
        return c.match(key || req, { ignoreSearch: true });
      }).catch(function () {});
      function net() {
        var p = nav ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
          : v ? fetch(req) : fetch(req, { cache: 'no-cache' });
        return p.then(function (res) {
          // Fill holes only (a file the install missed). index.html of a newer build must not land here.
          if (!nav && !other && res.ok && res.status === 200 && res.type === 'basic') {
            var copy = res.clone();
            e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {}));
          }
          return res;
        });
      }
      return saved.then(function (m) {
        if (m && !nav) return m;
        var n = net().catch(function () { return m || fallback(req, key); });
        if (!m) return n;
        return Promise.race([n, new Promise(function (r) { setTimeout(function () { r(m); }, NAV_WAIT); })]);
      });
    }

    self.addEventListener('fetch', function (e) {
      try {
        var req = e.request;
        if (req.method !== 'GET') return;
        var url = new URL(req.url);
        if (url.origin !== self.location.origin) return;
        // In scope, or the shared folder (update.js lives in ../_shared/, so offline play keeps it).
        if (req.url.indexOf(scope()) !== 0 && req.url.indexOf(shared()) !== 0) return;
        if (req.headers.has('range')) return;

        // version.json is never cached: it is the "is there a new build" probe.
        if (/\/version\.json$/.test(url.pathname)) {
          e.respondWith(fetch(req.url, { cache: 'no-store' }).catch(function () { return Response.error(); }));
          return;
        }

        var nav = req.mode === 'navigate';
        if (FAST) { e.respondWith(fast(e, req, url, nav)); return; }
        var key = nav ? navKey(req.url) : null;
        var net = nav
          ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
          : fetch(req, { cache: 'no-cache' });

        e.respondWith(net.then(function (res) {
          try {
            if (res && res.ok && res.status === 200 && res.type === 'basic') {
              var copy = res.clone();
              e.waitUntil(caches.open(CACHE).then(function (c) {
                return c.put(key || req, copy);
              }).catch(function () {}));
            }
          } catch (_) {}
          return res;
        }).catch(function () { return fallback(req, key); }));
      } catch (_) { /* let the browser handle it */ }
    });

    self.addEventListener('message', function (e) {
      try {
        var d = e.data || {};
        if (d.type === 'SKIP_WAITING') self.skipWaiting();
        else if (d.type === 'GET_BUILD') {
          var msg = { type: 'BUILD', build: build };
          if (e.ports && e.ports[0]) e.ports[0].postMessage(msg);
          else if (e.source) e.source.postMessage(msg);
        }
      } catch (_) {}
    });
  };
})(self);
