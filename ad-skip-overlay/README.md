# AdSkip

Personal sideload Android app (Kotlin, no Compose, no network). It watches one game
(default `cricketgames.hitwicket.strategy`), taps the skip or close button on its video ads,
backs out of Play Store or browser bounces, and can replay routes you recorded (for example
"collect free reward" button taps). It does nothing in any other app.

## Permissions

- Accessibility service (you turn it on by hand): reads the window of the game, performs taps and Back,
  takes screenshots (API 30+) for the image fallback and for route anchors, draws the small status dot and
  the record overlay as accessibility overlays.
- `VIBRATE`: one 200 ms buzz when a session is stuck or a route lap finishes.
- No INTERNET permission, no SYSTEM_ALERT_WINDOW. Routes and tweaks stay in the app's private storage.
- Android 13+ may grey out the accessibility toggle for sideloaded apps: App info > three dots >
  "Allow restricted settings", then turn the service on.

## Build

macOS (Apple silicon), needs JDK 21 (`brew install openjdk@21`) and the Android SDK
(`~/Library/Android/sdk` with `platforms;android-36` and `build-tools;36.0.0`):

    ./build-mac.sh          # signed release APK
    ./build-mac.sh --test   # unit tests first, then the APK

Output: `~/Downloads/builds/AdSkip-0.1.0.apk`. First run creates `adskip-release.keystore` and
`adskip-keystore.properties` (alias `adskip`) in `~/Downloads/builds`. Back both up: without them a
later APK cannot update the installed one. These files are separate from any other app's keystore.

Unit tests only (any machine with JDK 17+ and the SDK): `./gradlew :app:testDebugUnitTest`.

## First run

1. Install the APK, open AdSkip.
2. Follow the on-screen steps: allow restricted settings, turn on the AdSkip accessibility service,
   set battery to Unrestricted, add the two Quick Settings tiles (edit the tile panel: "AdSkip" and "AdSkip record").

## Use

- Tile "AdSkip": tap to arm or disarm. Armed opens the game if it is not on top, then handles ads and runs your
  enabled routes. Dot colours: green armed/route, blue skipping/bounce, amber waiting for a reward, red stuck/recording.
  A "DEV" badge shows when tweaks differ from default.
- Settings: every tweak, reset, Copy report (recent events), presets, copy/paste preset code.

## Recording a route

1. Open the game on the screen where the route starts (for example the home screen).
2. Tap the "AdSkip record" tile. A transparent overlay and a small Save / Discard chip appear.
3. Tap through the route normally. Each tap is passed through to the game and its surroundings are stored as a
   small image anchor, so the replay can check it is on the right screen.
   While an ad or the Play Store is on top, nothing is recorded; handle those yourself.
4. Tap Save (or the tile again). The route is named "Route n"; rename, reorder, enable or delete it in Routes.
5. Arm the tile: routes run in order whenever the game is on top and no ad session is active. If an anchor is not
   found within the wait time the runner presses Back once, skips that route and logs it.
   Routes are tied to portrait or landscape as recorded. "Copy routes code" / "Paste routes code" moves them between phones.

## Routes from screenshots (offline, no phone)

Builds the code that "Paste routes code" accepts from full-resolution phone screenshots (PNG or JPG) plus the tap point
of each step in screenshot pixels. It uses the app's own `RouteCodec`, `AnchorMatch` and the same downscale as
`ScreenGrab` (long side <= 720). Code: `app/src/test/java/com/pechpech/adskip/tools/RoutesFromShots.kt`.

Spec file (JSON; relative image paths are relative to the spec; `waitAfterMs` defaults to 1200; optional `"output"`):

```json
{"routes":[{"name":"Daily chest","steps":[{"image":"/abs/path/shot1.png","x":812,"y":1630,"waitAfterMs":1500}]}]}
```

Run (the env var is the switch; without it the test does nothing and passes):

```
ROUTES_SPEC=/abs/path/spec.json ./gradlew :app:testDebugUnitTest --tests '*RoutesFromShotsRun' --rerun -i
```

The code is printed between `----- ROUTES CODE BEGIN -----` and `----- ROUTES CODE END -----` and written to
`output` from the spec, else `<spec name>.routes-code.txt` next to the spec. Paste it under Routes > Paste routes code
(this replaces the stored routes).

Self-check: every step's anchor is matched against its own screenshot and the score is printed. Any score below 0.95
fails the run (no file is written). A WARNING means the anchor is nearly flat (gray std-dev < 8): pick a tap point
with some texture or edges around it, a flat anchor will not match in the app.

Limit: the JVM downscale is a plain bilinear resample like Android's `createScaledBitmap(filter = true)`, but
Skia's fixed-point rounding differs by about +-1 gray level, so on the phone scores are very slightly below the printed ones.

## 0.2: picture-match spot runner (Hitwicket, landscape)

Arm the tile while Hitwicket shows its **home screen in landscape** (the yellow PLAY button visible). By picture
matching only (templates in `assets/hitwicket.tpl`, no INTERNET permission) the runner walks 3 spots, one after another:

1. **daily**: home FREE gift -> Daily Rewards popup -> tap the green FREE (clapper icon) row, repeat after each ad until none is left -> red X -> home.
2. **featured**: Store > Featured Items -> tap every green GET with clapper icon until none -> home.
3. **chests**: Store > Chests -> OPEN NOW (ad button on Free Chest) until gone -> home.

First match fixes a screen scale (`calScale`, saved); "Reset calibration" in Settings clears it. The `spots`, thresholds
and ad caps are in the Tweak menu (`runner=routes` brings back the 0.1 route runner).

**Ad session + Try-all ladder**: during an ad the skip logic works as in 0.1. If a "Google Play" pill is on screen and
no close button can be found it climbs: L1 wait (default 10 s) for a close / end-card X, L2 Android Back, L3 Home and
relaunch the game, L4 buzz and stop. The report says which level worked ("ladder L2 worked") or "ladder failed".

**Hard limits** (tests enforce them): H1 never tap the Google Play pill or any Install / CTA / store button (a tap inside
the pill box is dropped and logged "refused: pill"); H2 never tap a price / buy button: a spot tap fires only at the
centre of a matched ad-button template, is refused if a never-tap template (price, cash price) overlaps it, and on the
Store Offers screen nothing is tapped; H3 no INTERNET permission, nothing leaves the phone.

**Copy report** (Settings) now starts with runner, calScale and a per-spot summary ("daily: 4 ads, stop=no button").
Rebuild templates from screenshots: `CUT_TEMPLATES=1 ./gradlew :app:testDebugUnitTest --tests '*TemplateCutter*'`.
