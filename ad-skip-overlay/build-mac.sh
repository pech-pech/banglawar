#!/bin/bash
# Build a signed AdSkip release APK on an Apple-silicon Mac (also runs on Linux).
# Output: ~/Downloads/builds/AdSkip-<versionName>.apk  (override dir with ADSKIP_OUT_DIR)
# Usage:  ./build-mac.sh          build release APK
#         ./build-mac.sh --test   run unit tests first, then build
# Compatible with macOS bash 3.2 (no associative arrays, no mapfile, no ${x,,}).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

die() { echo "build-mac.sh: $*" >&2; exit 1; }

RUN_TESTS=0
case "${1:-}" in
  --test) RUN_TESTS=1 ;;
  "") ;;
  *) die "unknown argument: $1 (only --test is supported)" ;;
esac

# --- JDK 21 (Homebrew openjdk@21 is keg-only, so it is not on PATH) ---
BREW_JDK="/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"
if [ -z "${JAVA_HOME:-}" ] && [ -d "$BREW_JDK" ]; then
  export JAVA_HOME="$BREW_JDK"
fi
if [ -n "${JAVA_HOME:-}" ]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi
command -v java >/dev/null 2>&1 || die "no Java found. Install it with: brew install openjdk@21"
command -v keytool >/dev/null 2>&1 || die "keytool not found (needs a real JDK 21; set JAVA_HOME)"

# --- Android SDK ---
SDK=""
for cand in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" "$HOME/Library/Android/sdk" \
            "/opt/homebrew/share/android-commandlinetools" "/usr/local/share/android-commandlinetools"; do
  if [ -n "$cand" ] && [ -d "$cand/platforms" ]; then SDK="$cand"; break; fi
done
[ -n "$SDK" ] || die "Android SDK not found. Expected ~/Library/Android/sdk with platforms;android-36 and build-tools;36.0.0"
export ANDROID_HOME="$SDK"
printf 'sdk.dir=%s\n' "$SDK" > "$SCRIPT_DIR/local.properties"
[ -d "$SDK/platforms/android-36" ] || echo "warning: $SDK/platforms/android-36 missing; Gradle may try to fetch it" >&2

# --- output dir and signing keystore (kept OUTSIDE the repo) ---
OUT_DIR="${ADSKIP_OUT_DIR:-$HOME/Downloads/builds}"
mkdir -p "$OUT_DIR"
KEYSTORE="$OUT_DIR/adskip-release.keystore"
KEYPROPS="$OUT_DIR/adskip-keystore.properties"

if [ ! -f "$KEYSTORE" ]; then
  [ ! -f "$KEYPROPS" ] || die "$KEYPROPS exists but $KEYSTORE is missing. Move the properties file away first."
  command -v openssl >/dev/null 2>&1 || die "openssl needed to create a random keystore password"
  PW="$(openssl rand -hex 16)"
  echo "Creating release keystore at $KEYSTORE (first run)"
  keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 \
    -storepass "$PW" -keypass "$PW" -alias adskip \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=AdSkip, O=Private" >/dev/null
  chmod 600 "$KEYSTORE"
  ( umask 077
    {
      printf 'ADSKIP_KEYSTORE=%s\n' "$KEYSTORE"
      printf 'ADSKIP_KEYSTORE_PASSWORD=%s\n' "$PW"
      printf 'ADSKIP_KEY_ALIAS=%s\n' "adskip"
      printf 'ADSKIP_KEY_PASSWORD=%s\n' "$PW"
    } > "$KEYPROPS" )
  chmod 600 "$KEYPROPS"
  echo "Back up BOTH files in $OUT_DIR: without them a future APK cannot update this one."
fi

[ -f "$KEYPROPS" ] || die "keystore exists but $KEYPROPS is missing; cannot sign. Restore it or delete the keystore to start over."

getprop() { sed -n "s/^$1=//p" "$KEYPROPS" | head -n 1; }
export ADSKIP_KEYSTORE="$(getprop ADSKIP_KEYSTORE)"
export ADSKIP_KEYSTORE_PASSWORD="$(getprop ADSKIP_KEYSTORE_PASSWORD)"
export ADSKIP_KEY_ALIAS="$(getprop ADSKIP_KEY_ALIAS)"
export ADSKIP_KEY_PASSWORD="$(getprop ADSKIP_KEY_PASSWORD)"
[ -f "$ADSKIP_KEYSTORE" ] || die "ADSKIP_KEYSTORE from $KEYPROPS does not point at a file: $ADSKIP_KEYSTORE"

# --- version ---
VERSION_NAME="$(sed -n 's/^[[:space:]]*versionName = "\(.*\)".*$/\1/p' app/build.gradle.kts | head -n 1)"
[ -n "$VERSION_NAME" ] || die "could not read versionName from app/build.gradle.kts"

# --- build ---
chmod +x ./gradlew
if [ "$RUN_TESTS" -eq 1 ]; then
  ./gradlew :app:testDebugUnitTest
fi
./gradlew :app:assembleRelease

APK_SRC="app/build/outputs/apk/release/app-release.apk"
[ -f "$APK_SRC" ] || die "expected $APK_SRC but it was not produced"
APK_DST="$OUT_DIR/AdSkip-$VERSION_NAME.apk"
cp "$APK_SRC" "$APK_DST"

echo
echo "APK:    $APK_DST"
if command -v shasum >/dev/null 2>&1; then
  echo "SHA-256: $(shasum -a 256 "$APK_DST" | cut -d' ' -f1)"
else
  echo "SHA-256: $(sha256sum "$APK_DST" | cut -d' ' -f1)"
fi
echo "Install: adb install -r \"$APK_DST\"   (or copy the file to the phone and open it)"
