# Your Gym Buddy release key — read this once, then back it up

## What it is

Every Android app is signed with a private key. Phones use the signature to check
that an update really comes from the same developer as the app already installed.

Gym Buddy's key lives in two files (never committed to git):

| File | What it is |
|---|---|
| `credentials/gym-buddy-release.keystore` | The key itself |
| `credentials/keystore.properties` | Its password and alias |

## Why it matters

**Every future update must be signed with this exact key.** If it's lost:

- Nobody with Gym Buddy installed can update — Android refuses an update signed
  with a different key.
- They'd have to uninstall (losing their data unless they exported a backup) and
  install the new version from scratch.
- There's no way to recover a lost key. Not from Google, not from anyone.

## Back it up — do this today

Put **both files** in **two separate places**:

1. **A password manager** (Bitwarden, 1Password, Google Password Manager notes…):
   attach `gym-buddy-release.keystore` and paste the contents of
   `keystore.properties` into a secure note.
2. **Somewhere offline**, e.g. a USB stick kept at home, or a private folder in
   your Google Drive / OneDrive.

Don't put them in a public GitHub repo, a WhatsApp group, or an email to anyone else.

## Building a signed APK

With both files in `credentials/`:

```bash
npm run apk
```

The signed APK lands in `dist/gym-buddy-<version>.apk`.

Before each release, bump `expo.version` and `expo.android.versionCode` (+1) in
`app.json` — Android only installs an update with a higher `versionCode`.

## When you move to the Play Store

Google Play uses **Play App Signing**: you upload builds signed with *this* key
(your "upload key"), and Google re-signs them for the store. Keep this key safe
anyway — you'll need it for every upload, and for GitHub/website builds.

One catch: apps installed from GitHub (signed with your key) and from the Play
Store (signed by Google's key) can't update each other. People switching from the
GitHub APK to the Play Store version should export a backup first, uninstall,
install from the Play Store, then restore the backup.
