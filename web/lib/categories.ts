import type { Lang } from "./i18n";

/** Top-level departments shown in main navigation, home showcase, and directories. */
export const DEPARTMENTS = [
  { slug: "beauty", en: "Beauty & care", bn: "সৌন্দর্য ও যত্ন" },
  { slug: "electronics", en: "Electronics", bn: "ইলেকট্রনিক্স" },
  { slug: "clothing", en: "Clothing & shoes", bn: "পোশাক ও জুতা" },
  { slug: "home", en: "Home & furniture", bn: "ঘর ও আসবাব" },
  { slug: "books", en: "Books", bn: "বই" },
  { slug: "grocery", en: "Groceries", bn: "মুদি" },
] as const;

/** Legacy beauty sub-groups, now surfaced as aisles under Beauty & care (legacy /c/* URLs remain live). */
export const BEAUTY_AISLES = [
  { slug: "skincare", en: "Skincare", bn: "ত্বকের যত্ন" },
  { slug: "sunscreen", en: "Sunscreen", bn: "সানস্ক্রিন" },
  { slug: "makeup", en: "Makeup", bn: "মেকআপ" },
  { slug: "hair", en: "Hair", bn: "চুল" },
  { slug: "body", en: "Body", bn: "শরীর" },
  { slug: "fragrance", en: "Fragrance", bn: "সুগন্ধি" },
  { slug: "personal", en: "Personal care", bn: "ব্যক্তিগত যত্ন" },
] as const;

/** All browseable groups (departments + legacy beauty aisles). */
export const GROUPS = [...DEPARTMENTS, ...BEAUTY_AISLES] as const;

export type DepartmentSlug = (typeof DEPARTMENTS)[number]["slug"];
export type BeautyAisleSlug = (typeof BEAUTY_AISLES)[number]["slug"];
export type GroupSlug = (typeof GROUPS)[number]["slug"];

const BEAUTY_AISLE_SET = new Set<string>(BEAUTY_AISLES.map((a) => a.slug));

/** Top-level shopping departments shown in navigation (hides empty Books until a shop is added). */
export const ACTIVE_DEPARTMENTS = DEPARTMENTS.filter((d) => d.slug !== "books");

/** Alias kept for shared browse/nav imports. */
export const ACTIVE_GROUPS = ACTIVE_DEPARTMENTS;

/** Product types come from dk_type() / dk_ctype() / dk_xtype() in db/migrations/. */
export const TYPES: Record<string, { group: GroupSlug; en: string; bn: string }> = {
  cleanser: { group: "skincare", en: "Face wash & cleansers", bn: "ফেসওয়াশ ও ক্লিনজার" },
  toner: { group: "skincare", en: "Toners & essences", bn: "টোনার ও এসেন্স" },
  serum: { group: "skincare", en: "Serums", bn: "সিরাম" },
  moisturizer: { group: "skincare", en: "Moisturisers", bn: "ময়েশ্চারাইজার" },
  mask: { group: "skincare", en: "Masks", bn: "মাস্ক" },
  eyecare: { group: "skincare", en: "Eye care", bn: "চোখের যত্ন" },
  skincare: { group: "skincare", en: "More skincare", bn: "আরও ত্বকের যত্ন" },
  sunscreen: { group: "sunscreen", en: "Sunscreen", bn: "সানস্ক্রিন" },
  lips: { group: "makeup", en: "Lips", bn: "ঠোঁট" },
  face_makeup: { group: "makeup", en: "Face makeup", bn: "ফেস মেকআপ" },
  eyes: { group: "makeup", en: "Eyes", bn: "চোখের মেকআপ" },
  nails: { group: "makeup", en: "Nails", bn: "নখ" },
  tools: { group: "personal", en: "Beauty tools & accessories", bn: "বিউটি টুলস ও এক্সেসরিজ" },
  shampoo: { group: "hair", en: "Shampoo", bn: "শ্যাম্পু" },
  conditioner: { group: "hair", en: "Conditioner", bn: "কন্ডিশনার" },
  haircare: { group: "hair", en: "Hair oils & care", bn: "চুলের তেল ও যত্ন" },
  body: { group: "body", en: "Body care", bn: "শরীরের যত্ন" },
  fragrance: { group: "fragrance", en: "Fragrance", bn: "সুগন্ধি" },
  personal: { group: "personal", en: "Personal care", bn: "ব্যক্তিগত যত্ন" },
  baby: { group: "personal", en: "Baby", bn: "শিশু" },
  men: { group: "personal", en: "Men", bn: "পুরুষ" },
  saree: { group: "clothing", en: "Sarees", bn: "শাড়ি" },
  three_piece: { group: "clothing", en: "Three-pieces & sets", bn: "থ্রি-পিস ও সেট" },
  kurta: { group: "clothing", en: "Kurtas & panjabis", bn: "কুর্তা ও পাঞ্জাবি" },
  tops: { group: "clothing", en: "Shirts & tops", bn: "শার্ট ও টপস" },
  bottoms: { group: "clothing", en: "Pants & skirts", bn: "প্যান্ট ও স্কার্ট" },
  outerwear: { group: "clothing", en: "Jackets & sweaters", bn: "জ্যাকেট ও সোয়েটার" },
  kids_wear: { group: "clothing", en: "Kids' wear", bn: "শিশুদের পোশাক" },
  shoes: { group: "clothing", en: "Shoes & sandals", bn: "জুতা ও স্যান্ডেল" },
  bags: { group: "clothing", en: "Bags & wallets", bn: "ব্যাগ ও ওয়ালেট" },
  accessories: { group: "clothing", en: "Accessories", bn: "এক্সেসরিজ" },
  watches: { group: "clothing", en: "Watches", bn: "ঘড়ি" },
  clothing_other: { group: "clothing", en: "More clothing", bn: "আরও পোশাক" },
  phone: { group: "electronics", en: "Phones", bn: "ফোন" },
  laptop: { group: "electronics", en: "Laptops", bn: "ল্যাপটপ" },
  tablet: { group: "electronics", en: "Tablets", bn: "ট্যাবলেট" },
  wearable: { group: "electronics", en: "Smartwatches", bn: "স্মার্টওয়াচ" },
  tv: { group: "electronics", en: "TVs", bn: "টিভি" },
  monitor: { group: "electronics", en: "Monitors", bn: "মনিটর" },
  audio: { group: "electronics", en: "Headphones & speakers", bn: "হেডফোন ও স্পিকার" },
  camera: { group: "electronics", en: "Cameras & CCTV", bn: "ক্যামেরা ও সিসিটিভি" },
  gaming: { group: "electronics", en: "Gaming", bn: "গেমিং" },
  networking: { group: "electronics", en: "Networking", bn: "নেটওয়ার্কিং" },
  printer: { group: "electronics", en: "Printers & projectors", bn: "প্রিন্টার ও প্রজেক্টর" },
  storage: { group: "electronics", en: "Storage", bn: "স্টোরেজ" },
  pc: { group: "electronics", en: "PCs & components", bn: "পিসি ও যন্ত্রাংশ" },
  appliance: { group: "electronics", en: "Home appliances", bn: "হোম অ্যাপ্লায়েন্স" },
  e_accessories: { group: "electronics", en: "Gadget accessories", bn: "গ্যাজেট অ্যাক্সেসরিজ" },
  electronics_other: { group: "electronics", en: "More electronics", bn: "আরও ইলেকট্রনিক্স" },
  furniture: { group: "home", en: "Furniture", bn: "আসবাব" },
  bedding: { group: "home", en: "Bedding & curtains", bn: "বিছানা ও পর্দা" },
  kitchen: { group: "home", en: "Kitchen & dining", bn: "রান্নাঘর ও ডাইনিং" },
  lighting: { group: "home", en: "Lighting & electrical", bn: "লাইটিং ও ইলেকট্রিক্যাল" },
  decor: { group: "home", en: "Decor", bn: "সাজসজ্জা" },
  home_other: { group: "home", en: "More for home", bn: "আরও ঘরের জিনিস" },
  fiction: { group: "books", en: "Fiction & poetry", bn: "গল্প ও কবিতা" },
  academic: { group: "books", en: "Academic & exams", bn: "পড়াশোনা ও পরীক্ষা" },
  kids_books: { group: "books", en: "Children's books", bn: "শিশুদের বই" },
  books_other: { group: "books", en: "More books", bn: "আরও বই" },
  staples: { group: "grocery", en: "Staples & cooking", bn: "চাল, ডাল, তেল" },
  snacks: { group: "grocery", en: "Snacks & biscuits", bn: "স্ন্যাকস ও বিস্কুট" },
  drinks: { group: "grocery", en: "Drinks, tea & coffee", bn: "পানীয়" },
  dairy: { group: "grocery", en: "Dairy, ice cream & eggs", bn: "দুধ, আইসক্রিম ও ডিম" },
  meat_fish: { group: "grocery", en: "Meat, fish & frozen", bn: "মাংস, মাছ ও ফ্রোজেন" },
  fresh: { group: "grocery", en: "Fruit & vegetables", bn: "ফল ও সবজি" },
  household: { group: "grocery", en: "Household", bn: "ঘরের জিনিস" },
  grocery_other: { group: "grocery", en: "More groceries", bn: "আরও মুদি" },
  other: { group: "personal", en: "Other", bn: "অন্যান্য" },
};

export const isBeautyAisle = (slug: string) => BEAUTY_AISLE_SET.has(slug);

export const departmentOfSlug = (slug: string): string => (BEAUTY_AISLE_SET.has(slug) ? "beauty" : slug);

export const departmentOfType = (ptype: string): DepartmentSlug => {
  const g = TYPES[ptype]?.group ?? "personal";
  return (BEAUTY_AISLE_SET.has(g) ? "beauty" : g) as DepartmentSlug;
};

export const groupOf = (slug: string) => GROUPS.find((g) => g.slug === slug);

export const departmentOf = (slug: string) => DEPARTMENTS.find((d) => d.slug === departmentOfSlug(slug));

export const typesIn = (slug: string): string[] => {
  if (slug === "beauty") return Object.keys(TYPES).filter((k) => BEAUTY_AISLE_SET.has(TYPES[k].group));
  return Object.keys(TYPES).filter((k) => TYPES[k].group === slug);
};

export const typeMatchesGroup = (ptype: string, groupSlug: string): boolean => {
  const t = TYPES[ptype];
  if (!t) return false;
  if (groupSlug === "beauty") return BEAUTY_AISLE_SET.has(t.group);
  return t.group === groupSlug;
};

export const groupName = (slug: string, lang: Lang) => groupOf(slug)?.[lang] ?? slug;
export const typeName = (slug: string, lang: Lang) => TYPES[slug]?.[lang] ?? slug;
