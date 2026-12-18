import "server-only";
import { q } from "@/lib/db";

export type ReviewMatch = {
  listing_a: number;
  listing_b: number;
  score: number;
  shop_a: string;
  title_a: string;
  brand_a: string | null;
  url_a: string;
  image_a: string | null;
  price_a: number | null;
  size_a: string | null;
  shop_b: string;
  title_b: string;
  brand_b: string | null;
  url_b: string;
  image_b: string | null;
  price_b: number | null;
  size_b: string | null;
};

export type ReviewReport = {
  id: number;
  listing_id: number;
  shop_name: string;
  title: string;
  url: string;
  reason: string;
  note: string | null;
  seen_price: number | null;
  current_price: number | null;
  n: number;
  outcome: string | null;
  last_at: string;
};

export type ShopHealth = {
  slug: string;
  name: string;
  total: number;
  fresh_48h: number;
  last_seen: string | null;
};

export type ClickSummary = {
  slug: string;
  name: string;
  clicks_7d: number;
  clicks_30d: number;
};

export type AdminSnapshot = {
  dbMb: number;
  dbLimitMb: number;
  reviewMatchCount: number;
  reviewReportCount: number;
  clicks7d: number;
  clicks30d: number;
  topClickedShops: ClickSummary[];
  matches: ReviewMatch[];
  reports: ReviewReport[];
  shops: ShopHealth[];
};

const NEON_FREE_LIMIT_MB = 512;

export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  const [sizeRows, countRows, matches, reports, shops, clickRows] = await Promise.all([
    q<{ bytes: string }>("select pg_database_size(current_database())::text as bytes"),
    q<{ matches_n: string; reports_n: string }>(
      `select
         (select count(*) from match_candidates where status = 'review')::text as matches_n,
         (select count(*) from reports
          where reviewed_at is null
            and (checked_at is null or (outcome = 'same' and reason in ('product', 'other')) or outcome = 'error'))::text as reports_n`,
    ),
    q<ReviewMatch>(
      `select
         mc.listing_a::int as listing_a,
         mc.listing_b::int as listing_b,
         round(mc.score::numeric, 1)::float as score,
         sa.name as shop_a, la.title as title_a, la.brand as brand_a, la.url as url_a, la.image_url as image_a,
         sla.price as price_a,
         case when la.size_value is not null and la.size_unit is not null then concat(la.size_value, la.size_unit) else null end as size_a,
         sb.name as shop_b, lb.title as title_b, lb.brand as brand_b, lb.url as url_b, lb.image_url as image_b,
         slb.price as price_b,
         case when lb.size_value is not null and lb.size_unit is not null then concat(lb.size_value, lb.size_unit) else null end as size_b
       from match_candidates mc
       join listings la on la.id = mc.listing_a
       join listings lb on lb.id = mc.listing_b
       join shops sa on sa.id = la.shop_id
       join shops sb on sb.id = lb.shop_id
       left join site_listing sla on sla.id = la.id
       left join site_listing slb on slb.id = lb.id
       where mc.status = 'review' and sa.active and sb.active
       order by mc.score desc, mc.created_at desc
       limit 30`,
    ),
    q<ReviewReport>(
      `select
         r.id::int as id,
         r.listing_id::int as listing_id,
         s.name as shop_name,
         l.title,
         l.url,
         r.reason,
         r.note,
         r.seen_price,
         sl.price as current_price,
         r.n,
         r.outcome,
         to_char(r.last_at at time zone 'Asia/Dhaka', 'YYYY-MM-DD HH24:MI') as last_at
       from reports r
       join listings l on l.id = r.listing_id
       join shops s on s.id = l.shop_id
       left join site_listing sl on sl.id = l.id
       where r.reviewed_at is null
         and (r.checked_at is null or (r.outcome = 'same' and r.reason in ('product', 'other')) or r.outcome = 'error')
       order by r.n desc, r.last_at desc
       limit 30`,
    ),
    q<ShopHealth>(
      `select
         s.slug,
         s.name,
         count(l.id)::int as total,
         count(l.id) filter (where l.last_seen >= now() - interval '48 hours')::int as fresh_48h,
         to_char(max(l.last_seen) at time zone 'Asia/Dhaka', 'YYYY-MM-DD HH24:MI') as last_seen
       from shops s
       left join listings l on l.shop_id = s.id
       where s.active
       group by s.id, s.slug, s.name
       order by fresh_48h asc, s.name asc`,
    ),
    q<ClickSummary>(
      `select
         s.slug,
         s.name,
         coalesce(sum(c.clicks) filter (where c.day >= ((now() at time zone 'Asia/Dhaka')::date - 6)), 0)::int as clicks_7d,
         coalesce(sum(c.clicks), 0)::int as clicks_30d
       from outbound_clicks c
       join shops s on s.id = c.shop_id
       where c.day >= ((now() at time zone 'Asia/Dhaka')::date - 29)
       group by s.slug, s.name
       order by clicks_7d desc, clicks_30d desc
       limit 10`,
    ).catch(() => [] as ClickSummary[]),
  ]);

  const bytes = Number(sizeRows[0]?.bytes ?? 0);
  const clicks7d = clickRows.reduce((a, r) => a + r.clicks_7d, 0);
  const clicks30d = clickRows.reduce((a, r) => a + r.clicks_30d, 0);
  return {
    dbMb: Math.round((bytes / (1024 * 1024)) * 10) / 10,
    dbLimitMb: NEON_FREE_LIMIT_MB,
    reviewMatchCount: Number(countRows[0]?.matches_n ?? 0),
    reviewReportCount: Number(countRows[0]?.reports_n ?? 0),
    clicks7d,
    clicks30d,
    topClickedShops: clickRows,
    matches,
    reports,
    shops,
  };
}
