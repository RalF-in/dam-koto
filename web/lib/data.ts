import "server-only";
import { cache } from "react";
import { q, tx } from "./db";
import { expandQuery, TYPE_WORDS } from "./search";
import { ACTIVE_DEPARTMENTS, departmentOfType, typesIn, type DepartmentSlug } from "./categories";
import type { Offer, Delivery } from "./cost";
import type { Day } from "./discount";

/** Shop placeholders ("no image" pictures, a bare site address) count as no photo, so the drawn stand-in shows instead. */
const PLACEHOLDER = /default-product|noimage|no-image|placeholder|^https?:\/\/[^/]+\/?$/i;
export const realImage = (u: string | null | undefined) => (u && !PLACEHOLDER.test(u) ? u : null);
const NO_IMG = `(i.image_url is null or i.image_url ~* '(default-product|noimage|no-image|placeholder|^https?://[^/]+/?$)')`;

export type Item = {
  key: string;
  name: string;
  brand: string | null;
  ptype: string;
  sizeValue: number | null;
  sizeUnit: string | null;
  bestShop: string;
  bestShopName: string;
  bestPrice: number;
  bestWas: number | null;
  image: string | null;
  shopCount: number;
  anyStock: boolean;
  dropAmt: number | null;
  drop7Amt: number | null;
  dropPct: number | null;
  drop7Pct: number | null;
  isLow30: boolean;
  drop30Amt: number | null;
  drop30Pct: number | null;
  saving: number | null;
  low30: number | null;
  daysTracked: number;
  perUnit: number | null;
};

const num = (v: unknown) => (v == null ? null : Number(v));

const ITEM_COLS = `i.key, i.name, i.brand, i.ptype, i.size_value, i.size_unit, i.best_shop, s.name best_shop_name,
  i.best_price, i.best_was, i.image_url, i.shop_count, i.any_stock, i.drop_amt, i.drop7_amt, i.drop_pct, i.drop7_pct,
  i.is_low30, i.drop30_amt, i.drop30_pct, i.saving, i.low30, i.days_tracked, i.per_unit`;

function toItem(r: Record<string, unknown>): Item {
  return {
    key: String(r.key),
    name: String(r.name),
    brand: (r.brand as string) ?? null,
    ptype: String(r.ptype),
    sizeValue: num(r.size_value),
    sizeUnit: (r.size_unit as string) ?? null,
    bestShop: String(r.best_shop),
    bestShopName: String(r.best_shop_name),
    bestPrice: Number(r.best_price),
    bestWas: num(r.best_was),
    image: realImage(r.image_url as string | null),
    shopCount: Number(r.shop_count),
    anyStock: Boolean(r.any_stock),
    dropAmt: num(r.drop_amt),
    drop7Amt: num(r.drop7_amt),
    dropPct: num(r.drop_pct),
    drop7Pct: num(r.drop7_pct),
    isLow30: Boolean(r.is_low30),
    drop30Amt: num(r.drop30_amt),
    drop30Pct: num(r.drop30_pct),
    saving: num(r.saving),
    low30: num(r.low30),
    daysTracked: Number(r.days_tracked ?? 0),
    perUnit: num(r.per_unit),
  };
}

export const getShopCount = cache(async () => {
  const r = await q<{ n: string }>("select count(distinct shop_id) n from site_listing");
  return Number(r[0]?.n ?? 0);
});

export type ShopSummary = {
  slug: string;
  name: string;
  baseUrl: string;
  itemCount: number;
  lastDay: string | null;
  departments: DepartmentSlug[];
  delivery: Delivery & { sourceUrl: string | null; checkedOn: string | null };
};

const DEPT_ORDER = new Map<string, number>(ACTIVE_DEPARTMENTS.map((d, i) => [d.slug, i]));

/** Active, live shops with product counts, covered departments, and delivery rules. */
export const getShops = cache(async (): Promise<ShopSummary[]> => {
  const rows = await q<{
    slug: string;
    name: string;
    base_url: string;
    item_count: string;
    last_day: string | Date | null;
    ptypes: string[] | null;
    inside_dhaka: number | null;
    outside_dhaka: number | null;
    free_over: number | null;
    cod: boolean | null;
    cod_fee: number | null;
    verified: boolean | null;
    source_url: string | null;
    checked_on: string | Date | null;
  }>(
    `select sh.slug, sh.name, sh.base_url,
            count(sl.id) item_count,
            max(sl.price_day) last_day,
            coalesce(array_agg(distinct sl.ptype) filter (where sl.ptype is not null and sl.ptype <> 'nonbeauty'), '{}') ptypes,
            d.inside_dhaka, d.outside_dhaka, d.free_over, d.cod, d.cod_fee, d.verified, d.source_url, d.checked_on
     from shops sh
     join site_listing sl on sl.shop_id = sh.id and sl.ptype <> 'nonbeauty'
     left join shop_delivery d on d.shop_id = sh.id
     where sh.active
     group by sh.id, sh.slug, sh.name, sh.base_url,
              d.inside_dhaka, d.outside_dhaka, d.free_over, d.cod, d.cod_fee, d.verified, d.source_url, d.checked_on
     order by count(sl.id) desc, sh.name asc`,
  );
  return rows.map((r) => {
    const depts = [...new Set((r.ptypes ?? []).map((pt) => departmentOfType(pt)).filter((d) => DEPT_ORDER.has(d)))]
      .sort((a, b) => (DEPT_ORDER.get(a) ?? 99) - (DEPT_ORDER.get(b) ?? 99));
    return {
      slug: r.slug,
      name: r.name,
      baseUrl: r.base_url,
      itemCount: Number(r.item_count),
      lastDay: r.last_day ? new Date(r.last_day).toISOString().slice(0, 10) : null,
      departments: depts,
      delivery: {
        inside: Number(r.inside_dhaka ?? 60),
        outside: Number(r.outside_dhaka ?? 120),
        freeOver: num(r.free_over),
        cod: r.cod == null ? true : Boolean(r.cod),
        codFee: Number(r.cod_fee ?? 0),
        verified: Boolean(r.verified),
        sourceUrl: r.source_url ?? null,
        checkedOn: r.checked_on ? new Date(r.checked_on).toISOString().slice(0, 10) : null,
      },
    };
  });
});

/** Fetch current item rows by keys (used to refresh saved lists). */
export async function getItemsByKeys(keys: string[]): Promise<Item[]> {
  const clean = [...new Set(keys.filter((k) => /^[pl]\d+$/.test(k)))].slice(0, 40);
  if (!clean.length) return [];
  const rows = await q(
    `select ${ITEM_COLS} from site_item i join shops s on s.slug = i.best_shop where i.key = any($1)`,
    [clean],
  );
  return rows.map(toItem);
}

export type DropWindow = "today" | "7d" | "low30";
export type Sort = "relevance" | "price" | "price_desc" | "unit" | "saving" | "off" | "drop_pct" | "drop_amt";
export const SORTS: Sort[] = ["relevance", "price", "price_desc", "unit", "saving", "off", "drop_pct", "drop_amt"];

export type Filters = {
  shops?: string[]; // sold at any of these shops
  brand?: string; // brand_key (lowercase brand)
  min?: number; // best price at least
  max?: number; // best price at most
  sale?: boolean; // on sale at some shop (at one of `shops` when given)
  stock?: boolean; // in stock somewhere
};

export type SearchArgs = Filters & {
  q?: string;
  group?: string;
  type?: string;
  multi?: boolean; // sold by more than one shop
  only?: boolean; // sold by exactly one shop (with a shop filter: only at that shop)
  dropWindow?: DropWindow;
  sort?: Sort;
  page?: number;
  limit?: number;
};

type Built = { where: string[]; params: unknown[]; scores: string[]; tokens: string[] };

const likeOf = (t: string) => "%" + t.replace(/[%_\\]/g, (c) => "\\" + c) + "%";

/** WHERE clauses for a search; `omit` leaves one filter out (for its own facet counts). */
function build(a: SearchArgs, omit?: "shops" | "brand"): Built {
  const tokens = expandQuery(a.q ?? "");
  const params: unknown[] = [];
  const p = (v: unknown) => (params.push(v), `$${params.length}`);
  const where: string[] = ["i.ptype <> 'nonbeauty'"];
  if (a.type) where.push(`i.ptype = ${p(a.type)}`);
  else if (a.group) where.push(`i.ptype = any(${p(typesIn(a.group))})`);
  if (a.multi) where.push("i.shop_count > 1");
  else if (a.only) where.push("i.shop_count = 1");
  if (a.dropWindow === "today") where.push("i.drop_amt > 0", "i.any_stock");
  else if (a.dropWindow === "7d") where.push("i.drop7_amt > 0", "i.any_stock");
  else if (a.dropWindow === "low30") where.push("i.is_low30", "i.any_stock");
  const shopF = a.shops?.length && omit !== "shops";
  if (shopF) where.push(`i.shops && ${p(a.shops)}::text[]`);
  if (a.brand && omit !== "brand") where.push(`i.brand_key = ${p(a.brand)}`);
  if (a.min) where.push(`i.best_price >= ${p(a.min)}`);
  if (a.max) where.push(`i.best_price <= ${p(a.max)}`);
  if (a.sale) where.push(shopF ? `i.sale_shops && ${p(a.shops)}::text[]` : "cardinality(i.sale_shops) > 0");
  if (a.stock) where.push("i.any_stock");
  const scores: string[] = [];
  for (const t of tokens) {
    const k = p(t);
    const like = p(likeOf(t));
    const ty = TYPE_WORDS[t] ? ` or i.ptype = ${p(TYPE_WORDS[t])}` : "";
    where.push(`(i.search_text like ${like} or ${k} <% i.search_text${ty})`);
    scores.push(`(case when i.search_text like ${like} then 1 else word_similarity(${k}, i.search_text) end)`);
  }
  return { where, params, scores, tokens };
}

const TRGM = "select set_config('pg_trgm.word_similarity_threshold', '0.5', true)";
async function run(tokens: string[], text: string, params: unknown[]) {
  return tokens.length ? (await tx([[TRGM, []], [text, params]]))[1] : await q(text, params);
}

/** Search and browse in one query. Fuzzy matching uses pg_trgm word similarity. */
export async function searchItems(a: SearchArgs): Promise<{ items: Item[]; total: number; tokens: string[] }> {
  const { where, params, scores, tokens } = build(a);
  if (tokens.length) {
    params.push(tokens[0] + "%");
    scores.push(`(case when lower(coalesce(i.brand,'')) like $${params.length} then 0.5 else 0 end)`);
  }
  const score = scores.length ? scores.join(" + ") : "0";
  const sort = a.sort ?? (tokens.length ? "relevance" : "price");
  const dropPctCol = a.dropWindow === "7d" ? "i.drop7_pct" : a.dropWindow === "low30" ? "i.drop30_pct" : "i.drop_pct";
  const dropAmtCol = a.dropWindow === "7d" ? "i.drop7_amt" : a.dropWindow === "low30" ? "i.drop30_amt" : "i.drop_amt";
  const order =
    sort === "price" ? "i.any_stock desc, i.best_price asc" :
    sort === "price_desc" ? "i.any_stock desc, i.best_price desc" :
    sort === "unit" ? "i.any_stock desc, i.per_unit asc nulls last, i.best_price" :
    sort === "saving" ? "i.saving desc nulls last, i.best_price" :
    sort === "off" ? "i.off_pct desc nulls last, i.saving desc nulls last" :
    sort === "drop_pct" ? `${dropPctCol} desc nulls last, ${dropAmtCol} desc nulls last, i.best_price asc` :
    sort === "drop_amt" ? `${dropAmtCol} desc nulls last, ${dropPctCol} desc nulls last, i.best_price asc` :
    tokens.length ? "score desc, i.any_stock desc, i.shop_count desc, i.best_price asc" :
    "i.any_stock desc, i.shop_count desc, i.saving desc nulls last";
  const limit = Math.min(a.limit ?? 24, 60);
  const offset = Math.max(0, ((a.page ?? 1) - 1) * limit);
  const text = `select ${ITEM_COLS}, ${score} score, count(*) over() total
    from site_item i join shops s on s.slug = i.best_shop
    where ${where.join(" and ")}
    order by ${order}, i.key limit ${limit} offset ${offset}`;
  const rows = await run(tokens, text, params);
  return { items: rows.map(toItem), total: Number(rows[0]?.total ?? 0), tokens };
}

export type Facets = {
  shops: { slug: string; name: string; n: number }[];
  brands: { key: string; name: string; n: number }[];
};

/** Counts for the filter panel: each facet ignores its own selection, so you can switch. */
export async function getFacets(a: SearchArgs): Promise<Facets> {
  const s = build(a, "shops");
  const b = build(a, "brand");
  const [shops, brands] = await Promise.all([
    run(s.tokens, `select x.slug, sh.name, count(*) n from site_item i cross join lateral unnest(i.shops) x(slug)
      join shops sh on sh.slug = x.slug where ${s.where.join(" and ")} group by 1, 2 order by 3 desc`, s.params),
    run(b.tokens, `select i.brand_key, max(i.brand) name, count(*) n from site_item i
      where ${b.where.join(" and ")} and i.brand_key is not null group by 1 order by 3 desc, 1 limit 60`, b.params),
  ]);
  const brandList = brands.map((r) => ({ key: String(r.brand_key), name: String(r.name), n: Number(r.n) }));
  if (a.brand && !brandList.some((x) => x.key === a.brand)) brandList.unshift({ key: a.brand, name: a.brand, n: 0 });
  return {
    shops: shops.map((r) => ({ slug: String(r.slug), name: String(r.name), n: Number(r.n) })),
    brands: brandList,
  };
}

type SP = Record<string, string | string[] | undefined>;

/** Reads filters from URL search params (shared by search, category, and deals pages). */
export function filtersFrom(sp: SP): Filters & { sort?: Sort } {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined));
  const all = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[]) : sp[k] ? [sp[k] as string] : []);
  const int = (k: string) => {
    const n = Math.round(Number(one(k)));
    return n > 0 ? n : undefined;
  };
  const sort = one("sort") as Sort | undefined;
  return {
    shops: all("shop").flatMap((x) => x.split(",")).filter((x) => /^[a-z0-9-]{2,30}$/.test(x)).slice(0, 10),
    brand: one("brand")?.toLowerCase().slice(0, 80) || undefined,
    min: int("min"),
    max: int("max"),
    sale: one("sale") === "1",
    stock: one("stock") === "1",
    sort: sort && SORTS.includes(sort) ? sort : undefined,
  };
}

/** "Where it's sold": more than one shop (multi=1 or sold=multi) or only one shop (only=1 or sold=only). */
export function soldFrom(sp: SP): { multi: boolean; only: boolean } {
  const multi = sp.multi === "1" || sp.sold === "multi";
  return { multi, only: !multi && (sp.only === "1" || sp.sold === "only") };
}

function balanceByDepartment(items: Item[], limit: number): Item[] {
  if (items.length <= limit) return items;
  const buckets = new Map<string, Item[]>();
  for (const it of items) {
    const dept = departmentOfType(it.ptype);
    const list = buckets.get(dept);
    if (list) list.push(it);
    else buckets.set(dept, [it]);
  }
  const queues = [...buckets.values()];
  const out: Item[] = [];
  const seen = new Set<string>();
  while (out.length < limit) {
    let added = false;
    for (const qList of queues) {
      const next = qList.shift();
      if (next && !seen.has(next.key)) {
        out.push(next);
        seen.add(next.key);
        added = true;
        if (out.length >= limit) break;
      }
    }
    if (!added) break;
  }
  return out;
}

/** "Dropped today": biggest drops since the previous check, balanced across departments; falls back to 7d drops, then discounts. */
export async function getDrops(limit = 10): Promise<{ items: Item[]; total: number; kind: "drops" | "drops7" | "deals" }> {
  const fetchLimit = limit * 4;
  const drops = await q(
    `select ${ITEM_COLS}, count(*) over() total from site_item i join shops s on s.slug = i.best_shop
     where i.drop_amt > 0 and i.any_stock and i.ptype <> 'nonbeauty'
     order by ${NO_IMG}, i.drop_pct desc nulls last, i.drop_amt desc limit $1`,
    [fetchLimit],
  );
  if (drops.length >= 3) {
    return { items: balanceByDepartment(drops.map(toItem), limit), total: Number(drops[0]?.total ?? 0), kind: "drops" };
  }
  const drops7 = await q(
    `select ${ITEM_COLS}, count(*) over() total from site_item i join shops s on s.slug = i.best_shop
     where i.drop7_amt > 0 and i.any_stock and i.ptype <> 'nonbeauty'
     order by ${NO_IMG}, i.drop7_pct desc nulls last, i.drop7_amt desc limit $1`,
    [fetchLimit],
  );
  if (drops7.length >= 3) {
    return { items: balanceByDepartment(drops7.map(toItem), limit), total: Number(drops7[0]?.total ?? 0), kind: "drops7" };
  }
  const deals = await q(
    `select ${ITEM_COLS}, count(*) over() total from site_item i join shops s on s.slug = i.best_shop
     where i.saving > 0 and i.any_stock and i.ptype <> 'nonbeauty' and i.shop_count > 1
     order by ${NO_IMG}, i.saving::float / (i.best_price + i.saving) desc, i.saving desc limit $1`,
    [fetchLimit],
  );
  if (deals.length) {
    return { items: balanceByDepartment(deals.map(toItem), limit), total: Number(deals[0]?.total ?? 0), kind: "deals" };
  }
  if (drops7.length) {
    return { items: balanceByDepartment(drops7.map(toItem), limit), total: Number(drops7[0]?.total ?? 0), kind: "drops7" };
  }
  return { items: balanceByDepartment(drops.map(toItem), limit), total: Number(drops[0]?.total ?? 0), kind: "drops" };
}

export const getDropCounts = cache(async (): Promise<{ today: number; d7: number; low30: number }> => {
  const r = await q<{ today: string; d7: string; low30: string }>(
    `select count(*) filter (where drop_amt > 0 and any_stock) today,
            count(*) filter (where drop7_amt > 0 and any_stock) d7,
            count(*) filter (where is_low30 and any_stock) low30
     from site_item where ptype <> 'nonbeauty'`,
  );
  return {
    today: Number(r[0]?.today ?? 0),
    d7: Number(r[0]?.d7 ?? 0),
    low30: Number(r[0]?.low30 ?? 0),
  };
});

/** Resolves a batch of saved/alert keys (including l<id> keys that later merged into p<id>) to live Items. */
export async function getItemsByKeysMap(keys: string[]): Promise<Record<string, Item>> {
  const clean = [...new Set(keys.filter((k) => /^[pl]\d{1,15}$/.test(k)))].slice(0, 50);
  if (!clean.length) return {};
  const rows = await q(
    `with req as (
       select k as req_key from unnest($1::text[]) k
     ), resolved as (
       select r.req_key,
              coalesce(case when r.req_key like 'l%' then 'p' || m.product_id end, r.req_key) as cur_key
       from req r
       left join matches m on r.req_key like 'l%' and m.listing_id = substring(r.req_key from 2)::bigint
     )
     select res.req_key, ${ITEM_COLS}
     from resolved res
     join site_item i on i.key = res.cur_key
     join shops s on s.slug = i.best_shop`,
    [clean],
  );
  const out: Record<string, Item> = {};
  for (const r of rows) out[String(r.req_key)] = toItem(r);
  return out;
}

export type Deal = Item & {
  listingId: number;
  shopName: string;
  price: number;
  was: number;
  claimed: number;
  real: number | null; // null until we have a week of history for this listing
  suspect: boolean;
  url: string;
};

export type DealSort = "real" | "off" | "price" | "price_desc";
export const DEAL_SORTS: DealSort[] = ["real", "off", "price", "price_desc"];

export type DealsArgs = {
  group?: string;
  shops?: string[];
  brand?: string;
  min?: number;
  max?: number;
  hideSuspect?: boolean;
  sort?: DealSort;
  page?: number;
  limit?: number;
};

function buildDeals(a: DealsArgs, omit?: "shops" | "brand") {
  const params: unknown[] = [];
  const p = (v: unknown) => (params.push(v), `$${params.length}`);
  const baseWhere = ["l.was > l.price", "l.in_stock", "l.ptype not in ('nonbeauty', 'other', 'clothing_other')"];
  if (a.group) baseWhere.push(`l.ptype = any(${p(typesIn(a.group))})`);
  if (a.min) baseWhere.push(`l.price >= ${p(a.min)}`);
  if (a.max) baseWhere.push(`l.price <= ${p(a.max)}`);

  const outerWhere: string[] = [];
  if (a.shops?.length && omit !== "shops") outerWhere.push(`d.shop_slug = any(${p(a.shops)}::text[])`);
  if (a.brand && omit !== "brand") outerWhere.push(`i.brand_key = ${p(a.brand)}`);
  if (a.hideSuspect) outerWhere.push("not d.suspect");

  const cte = `with d as (
    select l.id listing_id, l.shop_slug, sh.name shop_name, x.url,
      coalesce('p' || l.product_id, 'l' || l.id) key,
      l.price, l.was, l.days_tracked,
      (l.was - l.price) claimed,
      case when l.days_tracked >= 7 then greatest(l.med30 - l.price, 0) end real,
      (l.days_tracked >= 7 and l.reg_min30 is not null and l.was >= l.reg_min30 * 1.1 and l.price >= l.reg_min30 * 0.97) suspect
    from site_listing l
    join listings x on x.id = l.id
    join shops sh on sh.id = l.shop_id
    where ${baseWhere.join(" and ")}
  )`;
  const outer = outerWhere.length ? `where ${outerWhere.join(" and ")}` : "";
  return { cte, outer, params };
}

/**
 * Deals feed, sorted by real saving (or % off / price), with department, shop, brand, and price filtering.
 */
export async function getDeals(a: DealsArgs): Promise<{ deals: Deal[]; total: number; verifiedFrom: number }> {
  const { cte, outer, params } = buildDeals(a);
  const limit = Math.min(a.limit ?? 30, 60);
  const offset = Math.max(0, ((a.page ?? 1) - 1) * limit);
  const sort = a.sort ?? "real";
  const order =
    sort === "off" ? "d.suspect, (d.was - d.price)::float / d.was desc, d.claimed desc, d.listing_id" :
    sort === "price" ? "d.price asc, d.listing_id" :
    sort === "price_desc" ? "d.price desc, d.listing_id" :
    "d.suspect, coalesce(d.real, d.claimed) desc, d.claimed desc, d.listing_id";
  const rows = await q(
    `${cte}
     select ${ITEM_COLS}, d.listing_id, d.shop_name, d.price, d.was, d.claimed, d.real, d.suspect, d.url,
       count(*) over() total, (select max(days_tracked) from site_listing) max_days
     from d join site_item i on i.key = d.key join shops s on s.slug = i.best_shop
     ${outer}
     order by ${order}
     limit ${limit} offset ${offset}`,
    params,
  );
  return {
    deals: rows.map((r) => ({
      ...toItem(r),
      listingId: Number(r.listing_id),
      shopName: String(r.shop_name),
      price: Number(r.price),
      was: Number(r.was),
      claimed: Number(r.claimed),
      real: num(r.real),
      suspect: Boolean(r.suspect),
      url: String(r.url),
    })),
    total: Number(rows[0]?.total ?? 0),
    verifiedFrom: Number(rows[0]?.max_days ?? 0),
  };
}

export async function getDealsFacets(a: DealsArgs): Promise<Facets> {
  const s = buildDeals(a, "shops");
  const b = buildDeals(a, "brand");
  const [shops, brands] = await Promise.all([
    q<{ slug: string; name: string; n: string }>(
      `${s.cte}
       select d.shop_slug slug, d.shop_name name, count(*) n
       from d join site_item i on i.key = d.key
       ${s.outer}
       group by 1, 2 order by 3 desc`,
      s.params,
    ),
    q<{ brand_key: string; name: string; n: string }>(
      `${b.cte}
       select i.brand_key, max(i.brand) name, count(*) n
       from d join site_item i on i.key = d.key
       ${b.outer ? b.outer + " and" : "where"} i.brand_key is not null
       group by 1 order by 3 desc, 1 limit 60`,
      b.params,
    ),
  ]);
  const brandList = brands.map((r) => ({ key: String(r.brand_key), name: String(r.name), n: Number(r.n) }));
  if (a.brand && !brandList.some((x) => x.key === a.brand)) brandList.unshift({ key: a.brand, name: a.brand, n: 0 });
  return {
    shops: shops.map((r) => ({ slug: String(r.slug), name: String(r.name), n: Number(r.n) })),
    brands: brandList,
  };
}

export type ItemDetail = {
  item: Item;
  offers: Offer[];
  sellerStatus: { shop: string; status: string }[];
  history: Record<number, Day[]>; // listing id -> daily prices, oldest first
  firstDay: string | null;
  checkedAt: string | null;
};

export const getItem = cache(async (key: string): Promise<ItemDetail | null> => {
  const m = /^([pl])(\d+)$/.exec(key);
  if (!m) return null;
  const id = Number(m[2]);
  const byProduct = m[1] === "p";
  const [itemRows, offerRows, histRows] = await tx([
    [`select ${ITEM_COLS} from site_item i join shops s on s.slug = i.best_shop where i.key = $1`, [key]],
    [
      `select l.id, l.shop_slug, sh.name shop_name, x.url, l.price, l.was, l.in_stock, l.free_shipping, l.seller_status,
              l.first_day, l.price_day, d.inside_dhaka, d.outside_dhaka, d.free_over, d.cod, d.cod_fee, d.verified
       from site_listing l join listings x on x.id = l.id join shops sh on sh.id = l.shop_id
       left join shop_delivery d on d.shop_id = l.shop_id
       where ${byProduct ? "l.product_id" : "l.id"} = $1 order by l.price`,
      [id],
    ],
    [
      `with lod as (
         select distinct on (ps.listing_id, ps.taken_at::date) ps.listing_id, ps.taken_at::date d,
                dk_price(ps.regular_price, ps.sale_price) price, ps.regular_price regular
         from price_snapshots ps
         where ps.listing_id in (select id from site_listing where ${byProduct ? "product_id" : "id"} = $1)
         order by ps.listing_id, ps.taken_at::date, ps.taken_at desc
       ), sp as (
         select lod.*, lead(lod.d) over (partition by lod.listing_id order by lod.d) nd, l.last_seen::date ls
         from lod join listings l on l.id = lod.listing_id
       )
       select sp.listing_id, to_char(greatest(sp.d, current_date - 92) + n, 'YYYY-MM-DD') d, sp.price, sp.regular
       from sp, lateral generate_series(0, (case when sp.nd is null then greatest(sp.ls, sp.d) else sp.nd - 1 end) - greatest(sp.d, current_date - 92)) n
       order by sp.listing_id, 2`,
      [id],
    ],
  ]);
  if (!itemRows.length || !offerRows.length) return null;
  const offers: Offer[] = offerRows.map((r) => {
    const delivery: Delivery = {
      inside: Number(r.inside_dhaka ?? 60),
      outside: Number(r.outside_dhaka ?? 120),
      freeOver: num(r.free_over),
      cod: r.cod == null ? true : Boolean(r.cod),
      codFee: Number(r.cod_fee ?? 0),
      verified: Boolean(r.verified),
    };
    return {
      listingId: Number(r.id),
      shop: String(r.shop_slug),
      shopName: String(r.shop_name),
      url: String(r.url),
      price: Number(r.price),
      was: num(r.was),
      inStock: Boolean(r.in_stock),
      freeShipping: Boolean(r.free_shipping),
      delivery,
    };
  });
  const history: Record<number, Day[]> = {};
  for (const r of histRows) {
    const lid = Number(r.listing_id);
    if (r.price == null) continue;
    (history[lid] ??= []).push({ d: String(r.d), price: Number(r.price), regular: num(r.regular) });
  }
  const firstDays = offerRows.map((r) => r.first_day).filter(Boolean).map((d) => new Date(d as string).toISOString().slice(0, 10)).sort();
  const lastDays = offerRows.map((r) => r.price_day).filter(Boolean).map((d) => new Date(d as string).toISOString().slice(0, 10)).sort();
  return {
    item: toItem(itemRows[0]),
    offers,
    sellerStatus: offerRows.filter((r) => r.seller_status).map((r) => ({ shop: String(r.shop_name), status: String(r.seller_status) })),
    history,
    firstDay: firstDays[0] ?? null,
    checkedAt: lastDays.at(-1) ?? null,
  };
});

/** Similar for less: same product type, cheaper per unit (or cheaper overall), optional budget. */
const NO_SIMILAR = new Set(["skincare", "other", "personal", "men", "baby"]);

export async function getSimilar(it: Item, budget?: number | null, limit = 8): Promise<Item[]> {
  if (NO_SIMILAR.has(it.ptype)) return [];
  const params: unknown[] = [it.ptype, it.key];
  const where = ["i.ptype = $1", "i.key <> $2", "i.any_stock"];
  if (budget) {
    params.push(budget);
    where.push(`i.best_price <= $${params.length}`);
  } else if (it.perUnit != null && it.sizeUnit && it.sizeValue) {
    params.push(it.sizeUnit, it.perUnit, it.sizeValue);
    const n = params.length;
    where.push(`i.size_unit = $${n - 2}`, `i.per_unit < $${n - 1}`, `i.size_value between $${n} * 0.4 and $${n} * 2.5`);
    params.push(it.bestPrice);
    where.push(`i.best_price >= $${params.length} * 0.3`);
  } else {
    params.push(it.bestPrice);
    where.push(`i.best_price < $${params.length}`);
  }
  if (budget && it.sizeUnit) {
    params.push(it.sizeUnit);
    where.push(`(i.size_unit = $${params.length} or i.size_unit is null)`);
  }
  const rows = await q(
    `select ${ITEM_COLS} from site_item i join shops s on s.slug = i.best_shop
     where ${where.join(" and ")}
     order by ${NO_IMG}, i.shop_count > 1 desc, i.per_unit asc nulls last, i.best_price asc limit ${limit}`,
    params,
  );
  return rows.map(toItem);
}

export const getTypeCounts = cache(async (): Promise<Record<string, number>> => {
  const rows = await q<{ ptype: string; n: string }>("select ptype, count(*) n from site_item group by 1");
  return Object.fromEntries(rows.map((r) => [r.ptype, Number(r.n)]));
});
