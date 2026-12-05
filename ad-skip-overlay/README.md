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
