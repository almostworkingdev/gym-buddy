# Gym Buddy — Food Tracker Implementation Plan

> Executor: superpowers:executing-plans (Native, owner's standing choice). Ponytail full. TDD per task.

**Goal:** Protein-first food logging (search, typing, barcode), a recipe box with a manual builder and TikTok caption import.
**Spec:** `docs/superpowers/specs/2026-11-30-food-tracker-design.md` (approved).
**Tech:** existing stack + `expo-camera` (barcode), `expo-clipboard` (paste link). Versions from `expo/bundledNativeModules.json`, installed with npm.

## Global constraints
- Data on-device; only user-triggered network calls: Open Food Facts product lookup, TikTok oEmbed. Timeouts 8 s; offline → clear message, never a hang.
- Store caption text + link only — no video, audio or thumbnails.
- Canonical grams / kcal; nutrients per 100 g.
- Backups include all food data; older backups load with empty food data (`withDefaults`).

## Review focus
1. Caption with no amounts / emoji / odd units → parser returns no ingredients, never crashes; builder opens instead.
2. Barcode not in Open Food Facts, or offline → "Add this food" form, saved against the barcode.
3. Product with missing protein or kcal fields → treated as unknown (null), not 0; user asked to fill in.
4. Servings vs grams; lb users still log grams for food.
5. Targets with missing profile data → sensible default (no NaN).

## Tasks
1. **Data:** types (`Food`, `FoodEntry`, `Recipe`), `AppData.food`, migrate + backup validation. Tests: v1.4 data/backups load; round trip.
2. **Targets:** `proteinTarget(profile)`, `calorieTarget(profile, gymDays)` (spec §6.1); overrides in settings. Tests: values per build, rounding, defaults.
3. **Food table + search:** ~300 foods incl. SA staples; `searchFoods(q, custom)` (word-prefix match, custom/scanned first). Tests: count, SA staples present, energy ≈ 4P+4C+9F within 20%, search ranks.
4. **Store:** `logFood`, `editEntry`, `deleteEntry`, `addCustomFood`, `saveRecipe`, `deleteRecipe`, `logRecipePortion`, `cacheProduct`; `dayTotals(entries, day)`. Tests.
5. **Food tab + Home card + Profile targets** (UI). Screen tests: log by search, quick add, totals update, delete.
6. **Recipe box** (UI): list, manual builder (search + grams, steps, portions), detail with per-portion numbers, "Ate a portion", "Open video". Tests.
7. **Barcode:** `parseOffProduct(json)` pure + `lookupBarcode(code, fetch)` service + scanner screen (expo-camera) + not-found form. Tests: parse full/missing fields, not found, timeout.
8. **TikTok import:** `parseCaption(text)` → `{ ingredients: {name, grams|count}[], steps[] }` pure; `fetchTikTokCaption(url, fetch)` via oEmbed; import screen (paste link / clipboard / web: paste caption) → review screen → saved recipe. Tests with sample captions (amount formats, no-recipe caption).
9. **Release:** privacy policy update (+ sync test), About credit "Food data from Open Food Facts (ODbL)", version 1.5.0, fresh review, APK.
