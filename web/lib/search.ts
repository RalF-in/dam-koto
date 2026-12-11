/**
 * Query understanding for Bangla, English and Banglish.
 * The database does the fuzzy part (pg_trgm, so "sunscrin" still finds sunscreen);
 * this file turns Bangla script and common Banglish spellings into the English
 * words that shop titles use.
 */

// Bangla words and common Banglish or misspelled forms -> words used in shop titles.
// "moisturi" deliberately covers both moisturiser and moisturizer.
const RAW_SYNONYMS: Record<string, string> = {
  // Bangla script
  "লিপস্টিক": "lipstick", "লিপ": "lip", "লিপবাম": "lip balm", "লিপগ্লস": "lip gloss", "ঠোঁট": "lip",
  "সানস্ক্রিন": "sunscreen", "সানস্ক্রীন": "sunscreen", "সানব্লক": "sunblock",
  "ফেসওয়াশ": "face wash", "ফেইসওয়াশ": "face wash", "ফেস": "face", "ফেইস": "face", "ওয়াশ": "wash", "মুখ": "face",
  "ক্লিনজার": "cleanser", "সিরাম": "serum", "ক্রিম": "cream", "লোশন": "lotion",
  "ময়েশ্চারাইজার": "moisturi", "ময়শ্চারাইজার": "moisturi", "টোনার": "toner", "এসেন্স": "essence",
  "শ্যাম্পু": "shampoo", "শ্যাম্পো": "shampoo", "শ্যাম্পূ": "shampoo", "কন্ডিশনার": "conditioner",
  "তেল": "oil", "অয়েল": "oil", "চুল": "hair", "চুলের": "hair", "হেয়ার": "hair",
  "সাবান": "soap", "বডি": "body", "পারফিউম": "perfume", "সুগন্ধি": "perfume", "আতর": "attar", "বডিস্প্রে": "body spray",
  "কাজল": "kajal", "মাসকারা": "mascara", "আইলাইনার": "eyeliner", "আইশ্যাডো": "eyeshadow",
  "ফাউন্ডেশন": "foundation", "কনসিলার": "concealer", "পাউডার": "powder", "প্রাইমার": "primer",
  "হাইলাইটার": "highlighter", "ব্লাশ": "blush", "মেকআপ": "makeup", "রিমুভার": "remover",
  "নেইলপলিশ": "nail polish", "নেলপলিশ": "nail polish", "নেইল": "nail", "নখ": "nail",
  "মাস্ক": "mask", "ফেসমাস্ক": "face mask", "জেল": "gel", "স্ক্রাব": "scrub",
  "ব্রণ": "acne", "দাগ": "spot", "শিশু": "baby", "বেবি": "baby", "পুরুষ": "men", "ছেলেদের": "men",
  "ভিটামিন": "vitamin", "নিয়াসিনামাইড": "niacinamide", "অ্যালোভেরা": "aloe", "এলোভেরা": "aloe",
  "গোলাপজল": "rose water", "ডিওডোরেন্ট": "deodorant", "প্যাড": "pad", "স্যানিটারি": "sanitary",
  "টুথপেস্ট": "toothpaste", "পেট্রোলিয়াম": "petroleum", "জেলি": "jelly",
  // brands written in Bangla
  "নিভিয়া": "nivea", "পন্ডস": "ponds", "পণ্ডস": "ponds", "গার্নিয়ার": "garnier", "লরিয়েল": "loreal",
  "মেবেলিন": "maybelline", "ডাভ": "dove", "ভ্যাসলিন": "vaseline", "ভেসলিন": "vaseline", "সেটাফিল": "cetaphil",
  "লাক্স": "lux", "সানসিল্ক": "sunsilk", "হিমালয়া": "himalaya", "ল্যাকমে": "lakme", "লাকমে": "lakme",
  "নিউট্রোজিনা": "neutrogena", "বায়োরে": "biore", "ট্রেসেমি": "tresemme", "প্যান্টিন": "pantene",
  "সিম্পল": "simple", "অর্ডিনারি": "ordinary", "কসআরএক্স": "cosrx", "সেনোরা": "senora",
  "ক্লিন": "clean", "ক্লিয়ার": "clear", "গ্লো": "glow", "লাভলি": "lovely",
  // Banglish and frequent misspellings
  "sunscrin": "sunscreen", "sunscreem": "sunscreen", "sanscreen": "sunscreen", "sunskreen": "sunscreen",
  "lipstik": "lipstick", "lipistick": "lipstick", "lipstic": "lipstick",
  "facewash": "face wash", "fesh": "face", "fes": "face", "feswash": "face wash", "faceash": "face wash",
  "sampoo": "shampoo", "shampo": "shampoo", "shampu": "shampoo", "siram": "serum", "sirum": "serum",
  "krim": "cream", "kreem": "cream", "creem": "cream", "losion": "lotion", "loshon": "lotion",
  "tel": "oil", "chul": "hair", "chuler": "hair", "saban": "soap", "kajol": "kajal", "perfum": "perfume",
  "foundesion": "foundation", "fondation": "foundation", "moisturiser": "moisturi", "moisturizer": "moisturi",
  "moisturizing": "moisturi", "moisturising": "moisturi", "moistarizer": "moisturi", "mascra": "mascara",
  "niacinamid": "niacinamide", "vitamine": "vitamin", "vit": "vitamin", "tonar": "toner",
  "deodrant": "deodorant", "bodyspray": "body spray", "nailpolish": "nail polish",
  "loreal": "l oreal", "l'oreal": "l oreal",
};

// keys normalized the same way as queries (NFKC splits য় into য + nukta)
export const SYNONYMS: Record<string, string> = Object.fromEntries(
  Object.entries(RAW_SYNONYMS).map(([k, v]) => [k.normalize("NFKC"), v]),
);

const STOP = new Set([
  "price", "prices", "dam", "koto", "kot", "bd", "bangladesh", "original", "buy", "best", "the", "in", "of", "for",
  "and", "er", "dhaka", "দাম", "কত", "এর", "ও", "আর", "দেখান", "চাই",
]);

// A rough Bangla -> Latin transliteration, used only for words not in SYNONYMS
// (mostly brand names). The trigram search forgives the rest.
const CONS: Record<string, string> = {
  "ক": "k", "খ": "kh", "গ": "g", "ঘ": "gh", "ঙ": "ng", "চ": "ch", "ছ": "chh", "জ": "j", "ঝ": "jh", "ঞ": "n",
  "ট": "t", "ঠ": "th", "ড": "d", "ঢ": "dh", "ণ": "n", "ত": "t", "থ": "th", "দ": "d", "ধ": "dh", "ন": "n",
  "প": "p", "ফ": "f", "ব": "b", "ভ": "v", "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "sh", "ষ": "sh",
  "স": "s", "হ": "h", "\u09DC": "r", "\u09DD": "rh", "\u09DF": "y", "\u09A1\u09BC": "r", "\u09A2\u09BC": "rh", "\u09AF\u09BC": "y", "ৎ": "t", "ং": "ng", "ঃ": "", "ঁ": "",
};
const VOW: Record<string, string> = {
  "অ": "o", "আ": "a", "ই": "i", "ঈ": "i", "উ": "u", "ঊ": "u", "ঋ": "ri", "এ": "e", "ঐ": "oi", "ও": "o", "ঔ": "ou",
  "া": "a", "ি": "i", "ী": "i", "ু": "u", "ূ": "u", "ৃ": "ri", "ে": "e", "ৈ": "oi", "ো": "o", "ৌ": "ou",
};
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function transliterate(word: string): string {
  let out = "";
  const chars = [...word.normalize("NFKC")].reduce<string[]>((a, ch) => {
    // fold consonant + nukta back into one letter (য় ড় ঢ়)
    if (ch === "\u09BC" && a.length) a[a.length - 1] = (a[a.length - 1] + ch).normalize("NFC");
    else a.push(ch);
    return a;
  }, []);
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const d = BN_DIGITS.indexOf(c);
    if (d >= 0) { out += d; continue; }
    if (VOW[c] !== undefined) { out += VOW[c]; continue; }
    if (c === "্") continue; // hasant: no inherent vowel
    if (CONS[c] !== undefined) {
      out += CONS[c];
      const n = chars[i + 1];
      // add the inherent vowel between two consonants inside a word, not at its end
      if (n && CONS[n] !== undefined && i + 1 < chars.length - 1 && c !== "ং") out += "o";
      continue;
    }
    out += c;
  }
  return out;
}

const HAS_BANGLA = /[ঀ-৿]/;

export function normalize(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{M}\p{N}%.'+]+/gu, " ").trim();
}

/** Turn what a visitor typed into search tokens for the database. */
export function expandQuery(raw: string): string[] {
  const base = normalize(raw);
  if (!base) return [];
  const out: string[] = [];
  // two-word Bangla/Banglish phrases first ("ফেস ওয়াশ", "fesh wash")
  const words = base.split(" ");
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const pair = i + 1 < words.length ? w + words[i + 1] : "";
    if (pair && SYNONYMS[pair]) { out.push(...SYNONYMS[pair].split(" ")); i++; continue; }
    if (STOP.has(w)) continue;
    if (SYNONYMS[w]) { out.push(...SYNONYMS[w].split(" ")); continue; }
    if (HAS_BANGLA.test(w)) {
      const t = transliterate(w);
      if (t.length >= 2) out.push(t);
      continue;
    }
    out.push(w.replace(/^'+|'+$/g, ""));
  }
  return [...new Set(out.filter((t) => t.length >= 2 || /\d/.test(t)))].slice(0, 6);
}

/** Words that name a product type, so "sunscreen" also finds titles that only say "UV essence SPF50". */
export const TYPE_WORDS: Record<string, string> = {
  sunscreen: "sunscreen", sunblock: "sunscreen", spf: "sunscreen",
  lipstick: "lips", lip: "lips", gloss: "lips",
  cleanser: "cleanser", facewash: "cleanser", toner: "toner", essence: "toner", serum: "serum", ampoule: "serum",
  moisturi: "moisturizer", mask: "mask", shampoo: "shampoo", conditioner: "conditioner",
  perfume: "fragrance", fragrance: "fragrance", attar: "fragrance",
  foundation: "face_makeup", concealer: "face_makeup", powder: "face_makeup", primer: "face_makeup", blush: "face_makeup",
  mascara: "eyes", kajal: "eyes", eyeliner: "eyes", eyeshadow: "eyes", nail: "nails",
};
