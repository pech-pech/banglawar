# Game list contract (home page)

The home page `https://pech-pech.github.io/banglawar/` is built at deploy by
`tools/build_index.py` from one file per game. **Never edit or commit `pages/index.html`**
(it is in `.gitignore`). This stops game PRs clashing on one shared line.

## Add a game to the home page
Create `pages/<game>/game.json` in your game PR:

```json
{"title": "Swerve (bow proto)", "order": 202612251030}
```

- `title`: link text. `order`: number, small first. New games use the date and time
  (YYYYMMDDHHMM) so two PRs never pick the same number. `listed: false` hides a game.
- Your game folder also needs `manifest.webmanifest` (PWA contract) or it is not a game.

## Checks
- CI `Game list check` (`.github/workflows/game-list.yml`) fails a PR that commits
  `pages/index.html` or has a game folder without a valid `game.json`.
- Local: `python3 tools/build_index.py pages --check`; preview: `python3 tools/build_index.py pages`.

## Old PR still edits pages/index.html?
`git rm --cached pages/index.html` (or take main's side: deleted), add `pages/<game>/game.json`, push.
