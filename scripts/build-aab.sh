#!/usr/bin/env bash
# Builds a signed Android App Bundle for Google Play into dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:=/opt/android-sdk}"; export ANDROID_HOME
grep -q "SUPPORT_URL = ''" src/config.ts || { echo "Clear SUPPORT_URL in src/config.ts first: Google Play doesn't allow outside payment links (see docs/play-store.md §5)."; exit 1; }
grep -q "UPDATE_MANIFEST_URL = ''" src/config.ts || { echo "Clear UPDATE_MANIFEST_URL in src/config.ts and remove REQUEST_INSTALL_PACKAGES from app.json first: Play updates apps itself (see docs/play-store.md)."; exit 1; }
[ -f credentials/keystore.properties ] || { echo "credentials/keystore.properties missing — see docs/release-key.md"; exit 1; }
npx expo prebuild -p android --no-install
(cd android && ./gradlew bundleRelease --max-workers=3)
VERSION=$(node -p "require('./app.json').expo.version")
mkdir -p dist && cp android/app/build/outputs/bundle/release/app-release.aab "dist/gym-buddy-$VERSION.aab"
echo "Built dist/gym-buddy-$VERSION.aab"
