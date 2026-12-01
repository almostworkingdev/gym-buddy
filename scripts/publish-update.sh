#!/usr/bin/env bash
# Publishes an update for the sideloaded Android app.
#   scripts/publish-update.sh dist/gym-buddy-X.Y.Z-arm64.apk "Short notes for the update banner"
# 1. Replaces gym-buddy.apk on the `apk` branch (one file, history not kept — GitHub's 100 MB file limit).
# 2. Writes updates/latest.json on the current branch (version, versionCode, notes, URL, SHA-256) and pushes it.
# The APK must be signed with the release key and have a higher versionCode than what people have installed.
set -euo pipefail
cd "$(dirname "$0")/.."
APK="$1"; NOTES="${2:-}"
[ -f "$APK" ] || { echo "No such APK: $APK"; exit 1; }
BYTES=$(stat -c %s "$APK")
[ "$BYTES" -lt 99000000 ] || { echo "APK is over GitHub's 100 MB file limit — publish the arm64-only build."; exit 1; }
VERSION=$(node -p "require('./app.json').expo.version")
CODE=$(node -p "require('./app.json').expo.android.versionCode")
SHA=$(sha256sum "$APK" | cut -d' ' -f1)
REPO_URL=$(git remote get-url origin)
SLUG=almostworkingdev/gym-buddy

TMP=$(mktemp -d)
cp "$APK" "$TMP/gym-buddy.apk"
( cd "$TMP" && git init -q -b apk && git add gym-buddy.apk && git -c user.name="Gym Buddy" -c user.email="noreply@users.noreply.github.com" commit -qm "Gym Buddy $VERSION ($CODE)" && git push -q -f "$REPO_URL" apk )
rm -rf "$TMP"

mkdir -p updates
node -e '
const [version, code, notes, sha, bytes, slug] = process.argv.slice(1);
const m = { version, versionCode: Number(code), notes, apk: { url: `https://raw.githubusercontent.com/${slug}/apk/gym-buddy.apk`, sha256: sha, bytes: Number(bytes), abi: "arm64-v8a" } };
require("fs").writeFileSync("updates/latest.json", JSON.stringify(m, null, 2) + "\n");
' "$VERSION" "$CODE" "$NOTES" "$SHA" "$BYTES" "$SLUG"
git add updates/latest.json
git commit -qm "chore: publish update $VERSION ($CODE)"
git push -q
echo "Published $VERSION ($CODE): $BYTES bytes, sha256 $SHA"
