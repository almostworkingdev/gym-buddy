# Gym Buddy — Food Tracker Design

Date: 2026-11-30 · Status: Approved by owner (2026-11-30)
Items marked *(Claude's call)* were proposed by Claude, not decided by the owner.

## 1. Intent and why
The owner wants (1) to **hit protein for muscle** and (2) to **make their 60+ saved TikTok recipes easy to cook and count**. Food tracking must keep the app's promises: free, no account, no server, data on the phone.

## 2. Goals
1. Daily **protein target** front and centre; calories shown second.
2. Log food fast: **barcode scan**, **search**, **typing**, **saved recipes**.
3. **Recipe box:** paste/share a TikTok link → caption read automatically when it contains the recipe; otherwise a quick manual recipe builder. Protein/calories per portion; steps; link back to the video.

## 3. Non-goals (v1)
Photo food recognition (later), micronutrients, meal plans, restaurant databases, syncing, AI.

## 4. Anti-goals
Paywalls/ads/accounts; downloading or storing TikTok videos, audio or thumbnails (TikTok terms); sending data anywhere except the specific lookups below; pretending estimates are exact.

## 5. Approaches
| | Trade-off | Outcome |
|---|---|---|
| **A. Free sources on-device** | Free, private; SA barcode coverage patchy | **Chosen** |
| B. A + paid AI (photos, messy captions) | Better parsing; costs per use, needs server/key | Rejected for now |
| **C. Typing only** | Smallest; no barcode/TikTok | **Included as A's fallback** |

## 6. Design
### 6.1 Targets
- **Protein** = body weight × g/kg by build *(Claude's call)*: cut 2.2, lean 2.0, muscle 1.8, strength 1.8, general 1.6. Rounded to 5 g.
- **Calories** = Mifflin–St Jeor BMR × activity factor from gym days/week (≤2: 1.375, 3–4: 1.55, 5+: 1.725), then cut −20%, muscle +10%, others ±0 *(Claude's call)*. Shown smaller; labelled "estimate".
- Both editable in Profile.

### 6.2 Logging (Food tab)
- Today: protein ring ("112 / 150 g"), calories bar, list of entries (time, name, amount, protein, kcal), delete/edit.
- **Add:** barcode · search · quick add (just protein/kcal) · recipe portion.
- **Amount:** grams or servings (if the food has a serving size).

### 6.3 Foods
- **Built-in ingredient table** (~300 common foods incl. SA staples: biltong, pap, boerewors, chakalaka, rusks…) per 100 g: protein, kcal, carbs, fat. Values from public nutrition references; labelled approximate *(Claude's call; builder sources values)*.
- **Barcode:** camera scan → Open Food Facts product API (free, open data, ODbL — credit in About). Cache the product locally. Not found → "Add this food" form (name, per-100 g protein/kcal, optional serving) saved against that barcode.
- **Custom foods** saved and searchable. Search covers table + custom + scanned (local, offline).

### 6.4 Recipe box
- **Import from TikTok:** paste link (app offers the clipboard link if present) or Android share sheet → fetch TikTok's public **oEmbed** (title/caption, author). Parse caption lines with amounts ("200g chicken", "2 eggs", "1 cup rice") → match to foods → **review screen** to confirm/fix each match. Remaining lines become steps. Store caption text + link only.
- **No recipe in caption:** open the **manual builder** prefilled with the video title and link: add ingredients by search + amount, steps optional, portions.
- Recipe shows total and per-portion protein/kcal; **"Ate a portion"** logs it; **"Open video"** opens TikTok.

### 6.5 Elsewhere
- Home: protein progress card. Progress tab: protein-target hit days (last 7).
- Backup includes food log, custom foods, scanned products, recipes.
- Web/iPhone: barcode scanning off; search/typing/recipes work. TikTok link import may be blocked by the browser, so web offers **"paste caption text"** instead (same parser) *(Claude's call)*.

### 6.6 Privacy
Only two network calls, both user-triggered: barcode number → Open Food Facts; TikTok link → TikTok oEmbed. Nothing else leaves the phone. Privacy policy updated to say so.

## 6.7 Build order *(Claude's call)*
1. Targets + Food tab + search + typing + custom foods (useful on its own).
2. Recipe box with the manual builder (owner's captions are mixed, so this is a main path, not a fallback).
3. Barcode scan + Open Food Facts.
4. TikTok link import + caption parser + review screen.

## 7. Left to the builder
Food table values and sources, caption parsing rules, matching/fuzzy search, data model, camera/scanner library choice (Expo-supported), share-target setup, screen layouts, tests.
