#!/usr/bin/env bash
# Run on your own computer (needs git + the GitHub CLI `gh`, logged in).
# Turns each release/vX.Y.Z branch into a vX.Y.Z tag and GitHub Release, attaching dist/gym-buddy-X.Y.Z.apk if you have it.
set -euo pipefail
cd "$(dirname "$0")/.."
git fetch origin 'refs/heads/release/*:refs/remotes/origin/release/*'
for ref in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin/release/); do
  tag=${ref##*/}; ver=${tag#v}
  git rev-parse -q --verify "refs/tags/$tag" >/dev/null || git tag -a "$tag" "$ref" -m "Gym Buddy $ver"
  git push -q origin "$tag" || true
  if ! gh release view "$tag" >/dev/null 2>&1; then
    apk="dist/gym-buddy-$ver.apk"
    gh release create "$tag" --title "Gym Buddy $ver" --notes "See CHANGELOG.md" $([ -f "$apk" ] && echo "$apk")
  fi
done
