"""Tests for tools/build_index.py (run: python3 tests/game-list/test_build_index.py)."""
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build_index  # noqa: E402


def make(pages, slug, meta, manifest=True):
    d = os.path.join(pages, slug)
    os.makedirs(d)
    if manifest:
        open(os.path.join(d, 'manifest.webmanifest'), 'w').write('{}')
    if meta is not None:
        open(os.path.join(d, 'game.json'), 'w').write(meta if isinstance(meta, str) else json.dumps(meta))


def run():
    t = tempfile.mkdtemp()
    try:
        p = os.path.join(t, 'pages')
        os.makedirs(os.path.join(p, '_shared'))
        make(p, 'b-game', {'title': 'B & Co', 'order': 20})
        make(p, 'a-game', {'title': 'A', 'order': 10})
        make(p, 'hidden', {'title': 'H', 'order': 5, 'listed': False})
        make(p, 'not-a-game', None, manifest=False)
        entries, probs = build_index.load_games(p)
        assert probs == [], probs
        page = build_index.render(entries)
        assert page.index('a-game/') < page.index('b-game/'), 'order sort'
        assert 'hidden/' not in page, 'listed false hides'
        assert 'B &amp; Co' in page, 'title escaped'
        assert build_index.main(['x', p]) == 0 and os.path.isfile(os.path.join(p, 'index.html'))

        make(p, 'no-meta', None)
        make(p, 'bad-json', '{oops')
        make(p, 'bad-fields', {'title': '', 'order': 'x', 'listed': 'no', 'extra': 1})
        _, probs = build_index.load_games(p)
        text = '\n'.join(probs)
        for want in ('no-meta: game.json missing', 'bad-json: game.json unreadable',
                     '"title" must', '"order" must', '"listed" must', 'unknown keys'):
            assert want in text, (want, text)
        assert build_index.main(['x', p, '--check']) == 1
    finally:
        shutil.rmtree(t)

    # The real repo: every game has a valid game.json and pages/index.html is not committed.
    os.chdir(ROOT)
    assert build_index.main(['x', 'pages', '--check']) == 0
    print('PASS test_build_index')


if __name__ == '__main__':
    run()
