#!/usr/bin/env bash
# Builds a signed release APK into dist/. Needs Java 17 and ANDROID_HOME.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:=/opt/android-sdk}"; export ANDROID_HOME
[ -f credentials/keystore.properties ] || { echo "credentials/keystore.properties missing — see docs/release-key.md"; exit 1; }
npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew assembleRelease --max-workers=3 -PreactNativeArchitectures=arm64-v8a,armeabi-v7a)
VERSION=$(node -p "require('./app.json').expo.version")
mkdir -p dist
cp android/app/build/outputs/apk/release/app-release.apk "dist/gym-buddy-$VERSION.apk"
echo "Built dist/gym-buddy-$VERSION.apk"
