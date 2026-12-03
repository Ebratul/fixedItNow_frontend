import { areaInfo, placeIndex } from "./bd-locations";
import { DIVISIONS, type Division } from "./locations";

/**
 * "Smart query": turns free text such as "mirpur e ac thik korar lok lagbe 1500 takar moddhe" into directory filters
 * (service category, division, budget, minimum experience) plus whatever text is left to match by name.
 *
 * - Deterministic and local: no network, no model. It only recognises words from the lists below, so a miss
 *   simply leaves the text as a normal search, never a wrong filter.
 * - English, Banglish and Bangla. Districts and well-known areas map to their division (the directory filters by
 *   division).
 * - A category is used only if it exists in the live catalogue (`availableSlugs`), so a renamed or switched-off
 *   category is never searched.
 * - Same vocabulary as the AI service's rule-based extractor (rag_agent/app/heuristics.py). Keep them in step.
 */

export type SmartQuery = {
  category?: string;
  location?: Division;
  /** The exact area when it is more precise than a division: "dhaka/gazipur", "dhaka/dhaka/mirpur-model". */
  area?: string;
  maxPrice?: number;
  minExperience?: number;
  /** Text still worth matching against names and headlines, or undefined when nothing meaningful is left. */
  q?: string;
  /** True when at least one filter was recognised. */
  understood: boolean;
};

/** Keyed by the seeded category slugs. Multi-word phrases are matched before single words. */
export const CATEGORY_WORDS: Record<string, readonly string[]> = {
  electrical: [
    "electrician", "electrical", "electric", "electricity", "wiring", "rewiring", "wire", "switchboard", "switch board",
    "socket", "fuse", "circuit breaker", "light fitting", "ceiling fan", "fan repair", "current mistri", "bijli",
    "electric mistri", "ইলেকট্রিশিয়ান", "ইলেকট্রিক", "বিদ্যুৎ", "ওয়ারিং", "বৈদ্যুতিক",
  ],
  plumbing: [
    "plumber", "plumbing", "pipe", "pipeline", "leak", "leakage", "faucet", "tap", "basin", "commode", "toilet",
    "drain", "water tank", "water line", "pani pore", "pani porche", "pani lik", "kol mistri", "plumbing mistri",
    "প্লাম্বার", "পাইপ", "লিক", "ট্যাপ", "পানি পড়",
  ],
  "ac-repair": [
    "ac", "a/c", "air conditioner", "air conditioning", "aircon", "air con", "ac service", "ac servicing", "ac repair",
    "ac technician", "ac mistri", "এসি", "এয়ার কন্ডিশনার",
  ],
  "home-cleaning": [
    "cleaning", "cleaner", "clean", "deep clean", "deep cleaning", "house cleaning", "home cleaning", "sofa cleaning",
    "carpet cleaning", "kitchen cleaning", "bathroom cleaning", "porishkar", "porishkar korte", "পরিষ্কার", "ক্লিনিং",
  ],
  "appliance-repair": [
    "washing machine", "fridge", "refrigerator", "freezer", "oven", "microwave", "geyser", "water heater",
    "appliance", "appliances", "ওয়াশিং মেশিন", "ফ্রিজ", "রেফ্রিজারেটর", "মাইক্রোওয়েভ",
  ],
  // Not "রং": it is also the start of "রংপুর" (Rangpur).
  painting: ["painter", "painting", "paint", "wall paint", "rong", "rong mistri", "rong korte", "পেইন্ট", "রঙ"],
  carpentry: [
    "carpenter", "carpentry", "furniture", "woodwork", "wood work", "door repair", "cabinet", "kath mistri",
    "kather kaj", "কাঠমিস্ত্রি", "ফার্নিচার", "কার্পেন্টার", "কাঠ",
  ],
  "moving-shifting": [
    "moving", "shifting", "house shifting", "home shifting", "office shifting", "relocation", "packers", "movers",
    "basa bodol", "basha bodol", "basa shift", "বাসা বদল", "শিফটিং",
  ],
  "pest-control": [
    "pest", "pest control", "cockroach", "termite", "rodent", "rat", "mosquito", "bed bug", "bedbug", "telapoka",
    "tela poka", "uipoka", "idur", "তেলাপোকা", "উইপোকা", "ইঁদুর", "পেস্ট",
  ],
  "computer-it": [
    "laptop", "computer", "desktop", "pc", "wifi", "wi-fi", "network", "networking", "router", "internet", "printer",
    "software install", "windows install", "ল্যাপটপ", "কম্পিউটার", "ইন্টারনেট",
  ],
};

/** Words that carry no search meaning once the filters are taken out (English, Banglish). */
const FILLER = new Set(
  (
    "a an the i im i'm me my we our need needs needed want wanted looking look for find search get some someone " +
    "somebody person people pro pros professional professionals expert experts service services help please " +
    "urgent urgently asap near nearby around area in at to of from with and or my home house flat office job work " +
    "fix fixing repair repairing repairs install installation thik thikthak korte korar kora korbo korben kore lagbe " +
    "lage chai chaai dorkar proyojon jonno er e te ke r o ar lok manush mistri mistry bhai vai apu ekjon ekta " +
    "bhalo valo bhai valo vai koto kemon kothay kaj korbe dekhan den dao debe hobe ami amar amader amra amake " +
    "budget under below within max maximum upto up than less tk taka bdt years year yrs yr experience experienced " +
    "bochor bochorer bosor moddhe er-moddhe takar district division upazila thana zila jela bibhag city area elaka"
  ).split(/\s+/),
);

const BANGLA_FILLER = ["দরকার", "লাগবে", "চাই", "একজন", "জন্য", "এর", "মধ্যে", "টাকার", "টাকা", "বছর", "অভিজ্ঞতা", "আমার", "করতে", "করার", "ঠিক", "মিস্ত্রি"];

const BUDGET_MARKED =
  /(?:under|below|within|max(?:imum)?|upto|up to|budget(?: is| of)?|less than|er moddhe|এর মধ্যে|টাকার মধ্যে|বাজেট)\D{0,12}(\d[\d,]*(?:\.\d+)?)\s*(k\b|হাজার|hajar|thousand)?/i;
const BUDGET_CURRENCY =
  /(?:৳|bdt|tk\.?|taka)\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b)?|(\d[\d,]*(?:\.\d+)?)\s*(k\b|hajar|হাজার|thousand)?\s*(?:৳|bdt|tk\b|taka|টাকা)/i;
/** "2k er moddhe", "1500 takar moddhe", "৫০০০ টাকার মধ্যে", "3000 or less": the marker comes after the number. */
const BUDGET_TRAILING =
  /(\d[\d,]*(?:\.\d+)?)\s*(k\b|hajar|হাজার|thousand)?\s*(?:taka|tk|টাকা)?\s*(?:r |er |এর |ের )?(?:moddhe|modhye|মধ্যে|or less|max|maximum)/i;
const EXPERIENCE = /(\d{1,2})\s*\+?\s*(?:years?|yrs?|bochor|bosor|বছর)/i;

const MIN_BUDGET = 50;
const MAX_BUDGET = 1_000_000;

/** Bangla digits to ASCII so "১৫০০ টাকা" reads as 1500. */
function asciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Whole-word match for Latin words, with an optional plural "s"/"es" (so "ac" never matches "back", and "plumbers"
 * matches "plumber"); substring for Bangla script, which attaches case endings (ঢাকায়, মিরপুরে).
 */
function findWord(text: string, word: string): { index: number; length: number } | undefined {
  if (/^[\x00-\x7f]+$/.test(word)) {
    const m = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}(?:e?s)?(?![\\p{L}\\p{N}])`, "iu").exec(text);
    return m ? { index: m.index, length: m[0].length } : undefined;
  }
  const index = text.indexOf(word);
  return index >= 0 ? { index, length: word.length } : undefined;
}

type Hit<K> = { key: K; index: number; length: number };

/** Every key whose word list matches; for each key, the longest matching word. */
function matchAll<K extends string>(text: string, table: Record<K, readonly string[]>): Hit<K>[] {
  const hits: Hit<K>[] = [];
  for (const key of Object.keys(table) as K[]) {
    let best: Hit<K> | undefined;
    for (const word of table[key]) {
      const found = findWord(text, word);
      if (found && (!best || found.length > best.length)) best = { key, ...found };
    }
    if (best) hits.push(best);
  }
  return hits;
}

function toAmount(number: string, unit: string | undefined): number {
  const value = Number(number.replace(/,/g, ""));
  return unit && /k|hajar|হাজার|thousand/i.test(unit) ? Math.round(value * 1000) : Math.round(value);
}

function findBudget(text: string): { value: number; span: [number, number] } | undefined {
  for (const pattern of [BUDGET_MARKED, BUDGET_TRAILING, BUDGET_CURRENCY]) {
    const m = pattern.exec(text);
    if (!m) continue;
    const value = m[1] !== undefined ? toAmount(m[1], m[2]) : toAmount(m[3]!, m[4]);
    if (value >= MIN_BUDGET && value <= MAX_BUDGET) return { value, span: [m.index, m.index + m[0].length] };
  }
  return undefined;
}

export function parseSmartQuery(raw: string, availableSlugs: ReadonlySet<string> | readonly string[]): SmartQuery {
  const slugs = availableSlugs instanceof Set ? availableSlugs : new Set(availableSlugs);
  const text = asciiDigits(raw.normalize("NFC")).toLowerCase().trim();
  if (!text) return { understood: false };

  const removed: [number, number][] = [];

  // Categories: exactly one service recognised, or none (two different services are ambiguous: keep it a text search).
  const categoryHits = matchAll(text, CATEGORY_WORDS as Record<string, readonly string[]>).filter((h) => slugs.has(h.key));
  const category = categoryHits.length === 1 ? categoryHits[0]! : undefined;
  if (category) removed.push([category.index, category.index + category.length]);

  // Place: the most precise area consistent with every place word (division, district, upazila or city thana).
  const place = findPlace(text);
  if (place) removed.push(...place.spans);
  const placeInfo = areaInfo(place?.code);

  const budget = findBudget(text);
  if (budget) removed.push(budget.span);

  const exp = EXPERIENCE.exec(text);
  const minExperience = exp && Number(exp[1]) <= 60 ? Number(exp[1]) : undefined;
  if (exp && minExperience !== undefined) removed.push([exp.index, exp.index + exp[0].length]);

  // Leftover text: remove what was understood, then filler words, numbers and punctuation.
  let rest = text;
  for (const [start, end] of removed.sort((a, b) => b[0] - a[0])) rest = rest.slice(0, start) + " " + rest.slice(end);
  for (const word of BANGLA_FILLER) rest = rest.split(word).join(" ");
  const leftover = rest
    .split(/[\s,.;:!?/()"'“”-]+/)
    .filter((w) => w && !FILLER.has(w) && !/^\d+$/.test(w) && w.length > 1)
    .join(" ")
    .slice(0, 80)
    .trim();

  const result: SmartQuery = {
    ...(category && { category: category.key }),
    ...(placeInfo && { location: placeInfo.division }),
    ...(placeInfo && placeInfo.level !== "division" && { area: placeInfo.code }),
    ...(budget && { maxPrice: budget.value }),
    ...(minExperience !== undefined && { minExperience }),
    understood: Boolean(category || place || budget || minExperience !== undefined),
  };
  // With a recognised service the leftover is almost always filler ("thik korar lok"); keep it only without one.
  if (!category && leftover) result.q = leftover;
  return result;
}

/** Is `a` the same area as `b`, or inside it, or around it? */
const related = (a: string, b: string) => a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);

/**
 * Every place name in the text, then the deepest area consistent with all of them: "mirpur dhaka" is Mirpur Model;
 * "nawabganj dhaka" is the Nawabganj in Dhaka district. A name that is both a division and a district ("Dhaka",
 * "Chattogram") alone means the division. Names that stay ambiguous ("Kaliganj", in four districts) are not guessed.
 */
function findPlace(text: string): { code: string; spans: [number, number][] } | undefined {
  type Hit = { codes: string[]; index: number; length: number };
  const hits: Hit[] = [];
  for (const [name, codes] of placeIndex()) {
    const found = findWord(text, name);
    if (found) hits.push({ codes, ...found });
  }
  // A name inside a longer matched name ("uttara" in "uttara east") does not count on its own.
  const kept = hits.filter(
    (h) => !hits.some((o) => o !== h && o.length > h.length && o.index <= h.index && o.index + o.length >= h.index + h.length),
  );
  if (kept.length === 0) return undefined;

  // One name that is a chain of areas (division "dhaka" and district "dhaka/dhaka"): the broadest.
  const groups = kept.map((h) => {
    const chain = h.codes.every((c) => h.codes.every((d) => related(c, d)));
    return chain ? [h.codes.reduce((a, b) => (a.length <= b.length ? a : b))] : h.codes;
  });
  const candidates = [...new Set(groups.flat())].filter((code) => groups.every((g) => g.some((c) => related(code, c))));
  if (candidates.length === 0) return undefined;
  const depth = (c: string) => c.split("/").length;
  const deepest = Math.max(...candidates.map(depth));
  const best = candidates.filter((c) => depth(c) === deepest);
  const spans = kept.map((h) => [h.index, h.index + h.length] as [number, number]);
  if (best.length === 1) return { code: best[0]!, spans };
  // Still ambiguous: the area they all share, if any.
  const shared = best.reduce((acc, c) => {
    const a = acc.split("/");
    const b = c.split("/");
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(0, i).join("/");
  });
  return shared ? { code: shared, spans } : undefined;
}

export { DIVISIONS };
