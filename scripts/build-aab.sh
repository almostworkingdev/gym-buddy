#!/usr/bin/env bash
# Builds a signed Android App Bundle for Google Play into dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:=/opt/android-sdk}"; export ANDROID_HOME
[ -f credentials/keystore.properties ] || { echo "credentials/keystore.properties missing — see docs/release-key.md"; exit 1; }
npx expo prebuild -p android --no-install
(cd android && ./gradlew bundleRelease --max-workers=3)
VERSION=$(node -p "require('./app.json').expo.version")
mkdir -p dist && cp android/app/build/outputs/bundle/release/app-release.aab "dist/gym-buddy-$VERSION.aab"
echo "Built dist/gym-buddy-$VERSION.aab"
