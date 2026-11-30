# Plan — Share to app + read recipe videos (1.5.1)

Spec: docs/superpowers/specs/2026-11-30-share-import-design.md. Executor: Native, TDD for TS, ponytail.

1. **Text helpers (TS, TDD):** `spokenToDigits`, `transcriptToLines`, `dedupeLines` in `src/domain/caption.ts`. Tests: "two hundred grams of chicken", "half a cup", sentence split, OCR duplicates.
2. **Share intake:** expo-sharing plugin (text/plain, image/*, video/*); `useIncomingShare` handling in root layout → route `/recipes/import` with `shared` param (text) or `/recipes/read` with file uris. Tests with mocked expo-sharing.
3. **Native module `recipe-reader`:** Kotlin ML Kit OCR (image, video frames) + audio → 16 kHz WAV. JS wrapper with web/no-op fallback. Compile via gradle.
4. **Whisper:** install whisper.rn, model asset, metro `bin` ext, `transcribe(wav)` service.
5. **Read screen** `/recipes/read`: progress (frames → speech), cancel, results → builder via `captionToDraft`. Tests with mocked reader/whisper.
6. **Release 1.5.1:** privacy update, About credit (Whisper MIT, ML Kit), review, APK, owner device test checklist.
