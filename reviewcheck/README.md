# ReviewCheck

Private Android app (Kotlin, plain Views, Material 3). Share an Amazon product (amazon.com / amazon.co.uk) to ReviewCheck and a pop-up card shows the trust-adjusted rating from Null Fake, with FakeFind as backup. No ads, no analytics, no accounts. See `CONTRACT.md` for the design.

## Verified toolchain (built 2026-12-04)

| Part | Version |
| --- | --- |
| Gradle (wrapper) | 9.9.3 |
| Android Gradle Plugin | 9.5.3 |
| Kotlin | 2.2.10 (built into AGP 9; the `org.jetbrains.kotlin.android` plugin is NOT applied, AGP 9 rejects it) |
| JDK | 21 |
| compileSdk / targetSdk / minSdk | 36 / 36 / 26 |
| build-tools | 36.0.0 |
| androidx core-ktx | 1.18.0 (1.19.x needs compileSdk 37) |
| appcompat / activity-ktx / lifecycle / recyclerview / material | 1.8.0 / 1.13.0 / 2.11.1 / 1.4.0 / 1.14.0 |
| okhttp / coroutines / org.json (tests) / junit | 4.12.1 / 1.11.0 / 20260814 / 4.13.2 |

## Cloud container (Linux)

SDK is installed at `/root/android-sdk` (cmdline-tools, platform-tools, platforms;android-36, build-tools;36.0.0). `local.properties` is git-ignored; create it or export `ANDROID_HOME`:

```
export ANDROID_HOME=/root/android-sdk
cd /home/user/banglawar/reviewcheck
./gradlew :app:testDebugUnitTest :app:assembleDebug --max-workers=2
```

Debug APK: `app/build/outputs/apk/debug/app-debug.apk`. Do not unset `JAVA_TOOL_OPTIONS` (it carries the proxy truststore).

If Maven Central answers `429 Too Many Requests` (shared proxy rate limit), just re-run: Gradle keeps what it already downloaded, so each run gets further.

## Apple-silicon Mac

One-time: `brew install openjdk@21`; Android SDK at `~/Library/Android/sdk` with `platforms;android-36` and `build-tools;36.0.0`. Then:

```
./build-mac.sh          # release APK
./build-mac.sh --test   # unit tests first, then the APK
```

The script sets `JAVA_HOME` (Homebrew openjdk@21, if unset) and `ANDROID_HOME`, writes `local.properties`, creates `~/Downloads/builds/`, and on first run creates `~/Downloads/builds/reviewcheck-release.keystore` plus `reviewcheck-keystore.properties` (random password, mode 600, never in the repo). Result: `~/Downloads/builds/ReviewCheck-<versionName>.apk`, with its SHA-256 printed. Back up both keystore files: a later build signed with a different key cannot update an installed copy. `RC_OUT_DIR` overrides the output folder.

## Signing

The release build reads `RC_KEYSTORE`, `RC_KEYSTORE_PASSWORD`, `RC_KEY_ALIAS`, `RC_KEY_PASSWORD` from the environment, then `~/.gradle/gradle.properties`, then a git-ignored `keystore.properties` in this folder. If any is missing the release build is signed with the debug key so it never fails (fine for a quick test, not for long-term installs).

## Install

`adb install -r ~/Downloads/builds/ReviewCheck-0.1.0.apk`, or copy the file to the phone and open it (allow installs from that app once). Private use only: no store listing, no public link.
