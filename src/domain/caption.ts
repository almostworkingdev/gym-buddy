import { searchFoods } from './foods';
import type { Food } from './types';

/** Reads a recipe out of a video caption. Only the caption text and link are ever stored. */
export type Ingredient = { line: string; name: string; grams?: number; count?: number };
export type ParsedCaption = { title?: string; ingredients: Ingredient[]; steps: string[] };

const QTY = String.raw`(\d+\s+\d+\/\d+|\d+\/\d+|\d*[½¼¾⅓⅔]|\d+(?:\.\d+)?)`;
const UNITS: Record<string, number> = {
  g: 1, gr: 1, gram: 1, grams: 1, kg: 1000, ml: 1, l: 1000, litre: 1000, liter: 1000, litres: 1000, liters: 1000,
  cup: 240, cups: 240, tbsp: 15, tbs: 15, tablespoon: 15, tablespoons: 15, tsp: 5, teaspoon: 5, teaspoons: 5,
  kilo: 1000, kilos: 1000, kilogram: 1000, kilograms: 1000, mil: 1, mils: 1, millilitre: 1, millilitres: 1, milliliter: 1, milliliters: 1,
  oz: 28.35, lb: 453.6, lbs: 453.6, pound: 453.6, pounds: 453.6, scoop: 30, scoops: 30,
};
const COUNT_UNITS = 'slices?|cloves?|cans?|pieces?|pcs';
const UNIT = `(${Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|')}|${COUNT_UNITS})`;
const AMOUNT_FIRST = new RegExp(`^${QTY}\\s*(?:${UNIT}\\b\\.?)?\\s+(?:of\\s+)?(.+)$`, 'i');
const AMOUNT_LAST = new RegExp(`^(.+?)\\s*[-:–]?\\s+${QTY}\\s*${UNIT}\\b\\.?$`, 'i');
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const STEP = /^(?:step\s*)?(\d+)\s*[.):]\s*(.+)$/i;
const INGREDIENTS_HEAD = /^(ingredients?|what you(?:'|’)?ll need|you(?:'|’)?ll need|what you need)\b\s*:?\s*/i;
const METHOD_HEAD = /^(method|instructions|directions|steps|how to make( it)?)\b\s*:?\s*/i;
const SKIP = /\b(macros?|per serving|calories|cals|kcal)\b/i;

function qty(s: string): number {
  const t = s.trim();
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return +frac[1] / +frac[2];
  const uni = t.match(/^(\d*)([½¼¾⅓⅔])$/);
  if (uni) return (uni[1] ? +uni[1] : 0) + FRACTIONS[uni[2]];
  return +t;
}

function ingredient(line: string): Ingredient | null {
  if (line.length > 200) return null;
  const make = (name: string, q: string, unit?: string): Ingredient | null => {
    const n = name.trim().replace(/[.,;]+$/, '');
    if (!/\p{L}/u.test(n)) return null;
    const amount = qty(q);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const u = unit?.toLowerCase();
    if (!u && amount > 20) return { line, name: n, grams: Math.round(amount) }; // "200 chicken" means grams, not 200 chickens
    return u && UNITS[u] ? { line, name: n, grams: Math.round(amount * UNITS[u]) } : { line, name: n, count: amount };
  };
  const a = line.match(AMOUNT_FIRST);
  if (a) return make(a[3], a[1], a[2]);
  const b = line.match(AMOUNT_LAST);
  return b ? make(b[1], b[2], b[3]) : null;
}

const INLINE_AMOUNT = new RegExp(`\\s${QTY}\\s*${UNIT}\\b`, 'i');
/** "Protein cookies 🍪 40g whey" → ["Protein cookies 🍪", "40g whey"]. */
function splitLead(part: string): string[] {
  if (ingredient(part)) return [part];
  const m = part.match(INLINE_AMOUNT);
  if (m?.index === undefined) return [part];
  const rest = part.slice(m.index + 1);
  return ingredient(rest) ? [part.slice(0, m.index).trim(), rest] : [part];
}

const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/(\d),(\d)/g, '$1.$2').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/@[\w.]+/g, '').replace(/^[^\p{L}\p{N}½¼¾⅓⅔]+/u, '').trim();

export function parseCaption(text: string): ParsedCaption {
  const lines = text.split(/\r?\n/).map(clean).filter(Boolean);
  const out: ParsedCaption = { ingredients: [], steps: [] };
  let mode: 'ingredients' | 'method' | null = null;
  lines.forEach((raw, i) => {
    let line = raw;
    if (INGREDIENTS_HEAD.test(line)) { mode = 'ingredients'; line = line.replace(INGREDIENTS_HEAD, ''); }
    else if (METHOD_HEAD.test(line)) { mode = 'method'; line = line.replace(METHOD_HEAD, ''); }
    if (!line) return;
    const step = line.match(STEP);
    if (mode === 'method' || (step && !ingredient(step[2]))) {
      if (!SKIP.test(line)) out.steps.push(step ? step[2].trim() : line);
      return;
    }
    const parts = line.split(/[,;]|(?<=[!?:])\s+|(?<=\D\.)\s+/).map((p) => clean(p)).filter(Boolean).flatMap(splitLead);
    const found = parts.map(ingredient);
    if (i === 0) {
      const lead = parts.slice(0, Math.max(0, found.findIndex(Boolean)));
      const title = found.some(Boolean) ? lead.join(' ') : line;
      if (title) out.title = title;
    }
    if (SKIP.test(line) && i !== 0) return;
    for (const f of found) if (f) out.ingredients.push(f);
  });
  return out;
}

const stem = (w: string) => w.toLowerCase().replace(/(?:es|s)$/, '');

/** Best food for an ingredient name: most whole-word matches; drops leading words ("boneless skinless …") until something fits. */
function matchFood(name: string, own: Food[]): Food | undefined {
  const words = name.toLowerCase().split(/\s+/).filter(Boolean).map(stem);
  for (let k = 0; k < words.length; k++) {
    const q = words.slice(k);
    let best: Food | undefined;
    let bestScore = 0;
    for (const f of searchFoods(q.join(' '), own, 100)) {
      const fw = f.name.toLowerCase().split(/[^a-z0-9]+/).map(stem);
      // Recipes weigh food raw/dry unless they say cooked.
      const score = q.filter((w) => fw.includes(w)).length + (!q.includes('cooked') && /\b(raw|uncooked|dry)\b/.test(f.name.toLowerCase()) ? 0.5 : 0);
      if (score >= 1 && score > bestScore) { best = f; bestScore = score; }
    }
    if (best) return best;
  }
  return undefined;
}

export function captionToDraft(p: ParsedCaption, own: Food[]) {
  const ingredients: { line: string; foodId: string; grams: number }[] = [];
  const unmatched: string[] = [];
  for (const i of p.ingredients) {
    const f = matchFood(i.name, own);
    if (!f) { unmatched.push(i.line); continue; }
    ingredients.push({ line: i.line, foodId: f.id, grams: i.grams ?? Math.round((i.count ?? 1) * (f.servingG ?? 100)) });
  }
  return { name: p.title ?? 'TikTok recipe', ingredients, unmatched, steps: p.steps };
}

type Fetch = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

/** TikTok's public oEmbed: returns the caption (as "title") and author. Nothing else is downloaded. */
export async function fetchTikTokCaption(link: string, fetchFn: Fetch): Promise<{ caption: string; author?: string }> {
  let host = '';
  try { host = new URL(link.trim()).hostname; } catch { /* handled below */ }
  if (!/(^|\.)tiktok\.com$/.test(host)) throw new Error('not-tiktok');
  const res = await fetchFn(`https://www.tiktok.com/oembed?url=${encodeURIComponent(link.trim())}`).catch(() => null);
  if (!res?.ok) throw new Error('fetch-failed');
  const j = (await res.json().catch(() => ({}))) as { title?: string; author_name?: string };
  return { caption: j.title ?? '', ...(j.author_name ? { author: j.author_name } : {}) };
}

const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const NUM_WORD = `(?:${Object.keys(SMALL).join('|')}|hundred|thousand)`;
const NUM_RUN = new RegExp(`\\b${NUM_WORD}(?:[\\s-]+(?:and\\s+)?${NUM_WORD})*\\b`, 'gi');

function wordsToNumber(run: string): number {
  let total = 0, cur = 0;
  for (const w of run.toLowerCase().split(/[\s-]+/)) {
    if (w === 'and') continue;
    if (w === 'hundred') cur = (cur || 1) * 100;
    else if (w === 'thousand') { total += (cur || 1) * 1000; cur = 0; }
    else cur += SMALL[w] ?? 0;
  }
  return total + cur;
}

/** "two hundred grams", "one and a half kilos", "half a cup", "a tablespoon" → digits. */
export function spokenToDigits(text: string): string {
  const unitWords = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
  return text
    .replace(new RegExp(`\\b(${NUM_WORD}(?:[\\s-]+${NUM_WORD})*) and a half\\b`, 'gi'), (_, n: string) => `${wordsToNumber(n) + 0.5}`)
    .replace(/\b(?:a )?half (?:of )?an? /gi, '1/2 ')
    .replace(/\ba quarter (?:of )?an? /gi, '1/4 ')
    .replace(/\ba couple (?:of )?/gi, '2 ')
    .replace(NUM_RUN, (run) => String(wordsToNumber(run)))
    .replace(new RegExp(`\\b(?:an?)\\s+(?=(?:${unitWords})\\b)`, 'gi'), '1 ');
}

const NOT_FOOD = /^\S+\s*(?:minutes?|mins?|seconds?|secs?|hours?|hrs?|degrees?|°|percent|%|calories|cals|kcal|days?|times?|reps?|sets?)\b|\bprotein\b(?!\s*(?:powder|bar|shake))/i;

/** Spoken recipe → one candidate ingredient line per amount ("then add 2 eggs" → "2 eggs"). */
export function transcriptToLines(text: string): string[] {
  return spokenToDigits(text.replace(/\s+/g, ' '))
    .split(/[.,](?!\d)|[!?;]|\band\b|\bthen\b|\bplus\b|\bwith\b/i)
    .map((p) => { const i = p.search(/\d/); return i < 0 ? '' : p.slice(i).trim().replace(/[.,]+$/, ''); })
    .filter((p) => p && !NOT_FOOD.test(p));
}

/** Drop repeats (e.g. the same on-screen text in several video frames). */
export function dedupeLines(lines: string[]): string[] {
  const seen = new Set<string>();
  return lines.map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => {
    const k = l.toLowerCase();
    if (!l || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
