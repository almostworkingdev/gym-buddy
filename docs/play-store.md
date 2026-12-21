# Publishing Gym Buddy on Google Play — ready-to-use answers

Do this once you've paid the one-off US$25 Google Play developer fee.

## 1. Build the upload file
First set `SUPPORT_URL = ''` in `src/config.ts` (see §5) — the build script refuses otherwise.

Google Play needs an **.aab** (Android App Bundle), not an APK:

```bash
npm run aab
```
Output: `dist/gym-buddy-<version>.aab`, signed with your release key (`credentials/`). On first upload, accept **Play App Signing** — your key becomes the *upload key*; keep backing it up (see `docs/release-key.md`).

Before each upload: bump `expo.version` and `expo.android.versionCode` in `app.json`.

## 1b. Closed test first (new personal accounts)
Personal developer accounts created after 13 Nov 2023 must run a **closed test with at least 12 testers for 14 days in a row** before production release. Recruit friends early: upload the .aab to a closed testing track, add their Google emails, and keep them opted in for the full 14 days.

## 2. Store listing
- **App name:** Gym Buddy
- **Short description (≤ 80):** Free gym partner: plans your week, logs every set, shows your progress.
- **Full description:**
  Gym Buddy trains with you — free, no ads, no account.
  • Builds a weekly routine for your goal, experience, injuries and the gym you're at
  • Easy, Medium, Hard or Build-up sessions — weights go up as you get stronger
  • Fast set logging with a rest timer that buzzes even when your screen is off
  • "Machine taken?" swaps, "I'm done" and "I've still got more" buttons
  • Progress: weight, measurements, body-fat estimate, photos, strength charts, streaks
  • How-to guides for every exercise, plus daily training facts
  • Everything stays on your phone. Back up to a file whenever you like.
- **Category:** Health & Fitness
- **Contact email:** scotthodente@gmail.com
- **Privacy policy URL:** required. The repo is public, so this works: https://github.com/almostworkingdev/gym-buddy/blob/main/docs/privacy-policy.md

## 3. Data safety form
- Does the app collect or share user data? **No.** All data is processed and stored only on the device; nothing is sent off it. (Google's definition of "collected" means transmitted off the device.)
- Is data encrypted in transit? **Not applicable** (no data leaves the device).
- Can users request deletion? **Yes** — delete entries in the app, or clear app storage / uninstall.
- Location, photos: used **on-device only** for app features; not collected.

## 4. Other declarations
- **Target audience:** 18 and over.
- **Ads:** No.
- **Content rating questionnaire:** no violence, no user-generated content shared with others, no gambling → expect "Everyone"/PEGI 3 (Google decides).
- **Health apps declaration:** fitness tracking; not a medical device; no health data leaves the device.
- **Permissions:** location (foreground, find your saved gym), camera (progress photos), notifications (rest timer, reminders). No background location.

## 5. Support button and Google's payment rules
Google generally doesn't allow linking to outside payment pages from apps on Play. For the Play build set `SUPPORT_URL = ''` in `src/config.ts` (the button disappears), or later replace it with Google Play Billing. Check the current Play Payments policy before publishing.

## 6. GitHub APK users moving to Play
Play-installed and GitHub-installed copies are signed differently and can't update each other. Tell users: You → Settings → Export backup → uninstall → install from Play → Restore from backup.


## Health Connect (from 1.6.0)
The app reads Steps and Active calories burned from Health Connect. Before a Play Store release, complete the Health Connect declaration in Play Console (App content → Health apps / Health Connect permissions), explaining each permission: steps for weekly step challenges, active calories for the daily calorie target. The privacy policy already describes this.


## Self-updater (from 1.7.1)
The sideloaded APK updates itself from GitHub (`UPDATE_MANIFEST_URL` in `src/config.ts`, `REQUEST_INSTALL_PACKAGES` in `app.json`). Google Play doesn't allow apps to update themselves: before `npm run aab`, set `UPDATE_MANIFEST_URL = ''` and remove `android.permission.REQUEST_INSTALL_PACKAGES` from `app.json` (the script refuses otherwise).
