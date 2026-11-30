# Gym Buddy — Share to app + read recipe videos (1.5.1)

Date: 2026-11-30 · Status: Approved by owner (2026-11-30). Items marked *(Claude's call)* were proposed by Claude.

## Intent
Recipe-maker apps cost money; Gym Buddy can do it free. Owner: "should have it so that you can share to the app… so that it can scan one time instead of copying a link", and "there must be a way to get the ingredients from the video".

## Behaviour (Android)
1. Gym Buddy appears in Android's share sheet for **text/links, images and videos**.
2. **Link/text shared** (e.g. from TikTok → Share → More): the app opens straight on the recipe import, reads the caption (TikTok oEmbed) and goes to the review screen — no copy/paste. *(Owner suggested opening the Food tab; Claude proposed going straight to the review to save a tap.)*
3. **Screenshot(s) shared:** on-screen text read on the phone (Google ML Kit text recognition, bundled, offline) → same ingredient reader → review.
4. **Video shared** (owner taps TikTok's own *Save video*, then shares the file): the app reads
   - on-screen text from a frame about every 1.5 s (ML Kit), duplicates removed, and
   - speech, with **Whisper** (`whisper.rn`, `tiny.en` model bundled, ~31 MB) — owner chose a bigger app over a microphone prompt.
   All text → ingredient reader → review. Progress shown; can be cancelled.
5. The shared video/screenshot is read and then deleted. Only the recipe (and caption text/link if any) is kept.

## Legal / privacy
- The app never downloads anything from TikTok except the public oEmbed caption (unchanged). Videos come only from the user's own saved copy via TikTok's Save button.
- Reading screenshots/videos happens entirely on the phone; nothing is uploaded. No microphone permission.
- Privacy policy updated. Model licence (MIT) credited in About.

## Not included
iPhone/web (no share target, no Whisper); non-English speech (tiny.en is English-only) *(Claude's call: start English, add multilingual later if wanted)*.

## Build pieces *(Claude's call)*
- `expo-sharing` (Expo, first-party) config plugin + `getSharedPayloads()` (text without extra network) / `getResolvedSharedPayloadsAsync()` (files).
- Local Expo module `modules/recipe-reader` (Kotlin): `readImageText(uri)`, `readVideoFrames(uri, stepMs)`, `extractAudio16k(uri)` (MediaExtractor + MediaCodec → 16 kHz mono WAV). No emulator in the build container, so native code is compile-checked only; owner tests on device.
- `whisper.rn` + `ggml-tiny.en-q5_1.bin` asset.
- Pure TS: `transcriptToLines(text)` (spoken numbers → digits, sentence split), `mergeLines(...)` (dedupe OCR lines). Tested.
