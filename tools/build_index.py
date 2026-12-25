"""Build the games home page (pages/index.html) from per-game files.

Why: every game PR used to add its link to one shared line in pages/index.html,
so any two open game PRs clashed (PR 139, 140, 142, 145). Now each game owns
pages/<game>/game.json and the home page is built at deploy. Nobody edits
pages/index.html by hand; it is not in git (see .gitignore).

game.json shape:
  {"title": "Longdraw (bow proto)", "order": 180}
  title  : text on the home page link (required, non-empty string)
  order  : number, small first (required). New games: use the date and time,
           e.g. 202612251030, so two new games never pick the same number.
  listed : optional, false hides the game from the home page (default true)

Usage:
  python3 tools/build_index.py pages            write pages/index.html
  python3 tools/build_index.py pages --check    only validate (CI); exit 1 on a problem
  python3 tools/build_index.py pages --stdout   print the page instead of writing it
"""
import html
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stamp_build  # noqa: E402  (game_list = folders with manifest.webmanifest)

HEAD = (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
    '<title>Games</title><style>body{margin:0;min-height:100vh;background:#05060d;color:#dff;'
    'font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;'
    'justify-content:center;gap:24px}\n'
    'a{display:block;padding:22px 48px;border:2px solid #8ff;border-radius:14px;color:#dff;'
    'text-decoration:none;font-size:26px;box-shadow:0 0 16px #0cf}</style></head>\n'
)
KEYS = {'title', 'order', 'listed'}


def check_entry(slug, d):
    probs = []
    if not isinstance(d, dict):
        return ['%s: game.json must be an object' % slug]
    title, order, listed = d.get('title'), d.get('order'), d.get('listed', True)
    if not isinstance(title, str) or not title.strip():
        probs.append('%s: game.json "title" must be a non-empty string' % slug)
    if isinstance(order, bool) or not isinstance(order, (int, float)):
        probs.append('%s: game.json "order" must be a number' % slug)
    if not isinstance(listed, bool):
        probs.append('%s: game.json "listed" must be true or false' % slug)
    if set(d) - KEYS:
        probs.append('%s: game.json unknown keys %s' % (slug, sorted(set(d) - KEYS)))
    return probs


def load_games(pages):
    """Return (entries, problems). entries = [(order, slug, title, listed)], sorted."""
    entries, probs = [], []
    for slug in stamp_build.game_list(pages):
        path = os.path.join(pages, slug, 'game.json')
        if not os.path.isfile(path):
            probs.append('%s: game.json missing (add {"title": "...", "order": N})' % slug)
            continue
        try:
            with open(path, encoding='utf-8') as f:
                d = json.load(f)
        except (ValueError, OSError) as e:
            probs.append('%s: game.json unreadable: %s' % (slug, e))
            continue
        p = check_entry(slug, d)
        probs += p
        if not p:
            entries.append((d['order'], slug, d['title'].strip(), d.get('listed', True)))
    entries.sort(key=lambda e: (e[0], e[1]))
    return entries, probs


def render(entries):
    links = ''.join('<a href="%s/">%s</a><br>' % (html.escape(slug, quote=True), html.escape(title, quote=False))
                    for _, slug, title, listed in entries if listed)
    return HEAD + '<body><h1>Games</h1>' + links + '</body></html>\n'


def tracked_index(pages):
    """True if pages/index.html is committed in git (it must not be)."""
    try:
        out = subprocess.run(['git', 'ls-files', '--error-unmatch', os.path.join(pages, 'index.html')],
                             capture_output=True, text=True)
    except OSError:
        return False
    return out.returncode == 0


def main(argv):
    args = [a for a in argv[1:] if not a.startswith('--')]
    flags = {a for a in argv[1:] if a.startswith('--')}
    if len(args) != 1 or flags - {'--check', '--stdout'}:
        print(__doc__, file=sys.stderr)
        return 2
    pages = args[0]
    entries, probs = load_games(pages)
    if '--check' in flags and tracked_index(pages):
        probs.append("%s/index.html is committed. It is built at deploy from each game's game.json; "
                     'do not edit it. Fix: git rm --cached %s/index.html, then add pages/<game>/game.json'
                     % (pages, pages))
    for p in probs:
        print(p)
    if probs:
        print('FAIL %d problems' % len(probs))
        return 1
    page = render(entries)
    if '--stdout' in flags:
        sys.stdout.write(page)
    elif '--check' not in flags:
        with open(os.path.join(pages, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page)
    shown = sum(1 for e in entries if e[3])
    print('OK %d games, %d on the home page' % (len(entries), shown),
          file=sys.stderr if '--stdout' in flags else sys.stdout)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
