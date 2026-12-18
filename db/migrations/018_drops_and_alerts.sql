-- Price drop windows (today, 7-day, 30-day lows) in site_listing/site_item,
-- plus accountless price-drop alert tables (alert_subscribers, price_alerts).

drop materialized view if exists site_item;
drop materialized view if exists site_listing;

create materialized view site_listing as
with active_listings as (
  select l.*
  from listings l
  join shops sh on sh.id = l.shop_id and sh.active
), lod as (
  select distinct on (listing_id, taken_at::date)
         listing_id, taken_at::date d, public.dk_price(regular_price, sale_price) price, regular_price, in_stock
  from price_snapshots
  order by listing_id, taken_at::date, taken_at desc
), spans as (
  -- A snapshot row now means "the price changed". It holds until the next change, or until the listing was last seen.
  select s.listing_id, s.d, s.price, s.regular_price, s.in_stock,
         case when s.nd is null then greatest(s.ls, s.d) else s.nd - 1 end e
  from (select lod.*, lead(lod.d) over (partition by lod.listing_id order by lod.d) nd, l.last_seen::date ls
        from lod join active_listings l on l.id = lod.listing_id) s
  where s.price is not null
), daily as (
  select sp.listing_id, (greatest(sp.d, current_date - 35) + n) d, sp.price, sp.regular_price, sp.in_stock
  from spans sp, lateral generate_series(0, sp.e - greatest(sp.d, current_date - 35)) n
), ranked as (
  select *, row_number() over (partition by listing_id order by d desc) rn from daily
), tr as (
  select listing_id, min(greatest(d, current_date - 92)) first_day,
         sum(e - greatest(d, current_date - 92) + 1) days_tracked
  from spans where e >= greatest(d, current_date - 92) group by listing_id
), hist as (
  select r.listing_id, t.days_tracked, t.first_day,
    min(r.price) filter (where r.d > current_date - 30) low30,
    percentile_disc(0.5) within group (order by r.price) filter (where r.d > current_date - 30) med30,
    max(r.price) filter (where r.rn = 2) prev_price,
    max(r.price) filter (where r.rn between 2 and 8) high7,
    max(r.price) filter (where r.d > current_date - 30) high30,
    min(r.regular_price) filter (where r.d > current_date - 30) reg_min30
  from ranked r join tr t using (listing_id) group by r.listing_id, t.days_tracked, t.first_day
), latest as (
  select * from ranked where rn = 1
), live as (
  select l.* from active_listings l
  join (select shop_id, max(last_seen) m from active_listings group by shop_id) s on s.shop_id = l.shop_id
  where l.last_seen > s.m - interval '3 days'
    and s.m > (select max(last_seen) from active_listings) - interval '7 days'
)
select l.id, l.shop_id, sh.slug shop_slug,
  coalesce(l.size_value, sz.v) size_value, coalesce(l.size_unit, sz.u) size_unit,
  case cat.slug when 'clothing' then public.dk_ctype(l.title, l.shop_category_path) when 'cosmetics' then public.dk_type(l.title, l.shop_category_path) else public.dk_xtype(cat.slug, l.title, l.shop_category_path) end ptype,
  m.product_id,
  lt.price, case when lt.regular_price > lt.price then lt.regular_price end was,
  coalesce(lt.in_stock, true) in_stock, lt.d price_day,
  h.days_tracked, h.first_day, h.low30, h.med30, h.prev_price, h.reg_min30,
  l.seller_status,
  (l.attributes->>'free_shipping')::boolean free_shipping,
  h.high7, h.high30
from live l
join shops sh on sh.id = l.shop_id and sh.active
left join categories cat on cat.id = l.category_id
join latest lt on lt.listing_id = l.id
join hist h on h.listing_id = l.id
left join matches m on m.listing_id = l.id
left join lateral public.dk_size(l.title) sz on true;

create unique index site_listing_id on site_listing (id);
create index site_listing_product on site_listing (product_id);
create index site_listing_ptype on site_listing (ptype);

create materialized view site_item as
with g as (
  select coalesce('p' || sl.product_id, 'l' || sl.id) key, sl.*, l.title, l.brand, l.image_url
  from site_listing sl join listings l on l.id = sl.id where sl.ptype <> 'nonbeauty'
), best as (
  select distinct on (key) key, id best_listing, shop_slug best_shop, price best_price, was best_was,
         title, brand, ptype, size_value, size_unit, image_url
  from g order by key, (not in_stock), price, id
), agg as (
  select key, count(distinct shop_id) shop_count, bool_or(in_stock) any_stock,
         max(prev_price - price) filter (where in_stock and prev_price > price) drop_amt,
         max(high7 - price) filter (where in_stock and high7 > price) drop7_amt,
         max(high30) filter (where in_stock) high30,
         min(med30) filter (where in_stock) med30,
         max(coalesce(case when days_tracked >= 7 then med30 end, was) - price) filter (where was > price) saving,
         min(low30) low30, max(days_tracked) days_tracked,
         string_agg(distinct lower(title), ' ') titles,
         array_agg(distinct shop_slug order by shop_slug) shops,
         array_agg(distinct shop_slug order by shop_slug) filter (where was > price and in_stock) sale_shops
  from g group by key
)
select b.key, coalesce(p.name, b.title) name, coalesce(nullif(b.brand,''), p.brand) brand, b.ptype,
  coalesce(p.size_value, b.size_value) size_value, coalesce(p.size_unit, b.size_unit) size_unit,
  b.best_listing, b.best_shop, b.best_price, b.best_was, b.image_url,
  a.shop_count, a.any_stock, a.drop_amt, greatest(a.saving, 0) saving, a.low30, a.days_tracked,
  case when coalesce(p.size_value, b.size_value) > 0 and coalesce(p.size_unit, b.size_unit) in ('ml','g')
       then round(b.best_price * 100.0 / coalesce(p.size_value, b.size_value), 2)
       when coalesce(p.size_value, b.size_value) > 0 then round(b.best_price * 1.0 / coalesce(p.size_value, b.size_value), 2) end per_unit,
  lower(coalesce(b.brand,'') || ' ' || coalesce(p.name,'') || ' ' || a.titles) search_text,
  a.shops, coalesce(a.sale_shops, '{}') sale_shops,
  nullif(lower(trim(coalesce(nullif(b.brand,''), p.brand))), '') brand_key,
  case when b.best_was > b.best_price then round((b.best_was - b.best_price) * 100.0 / b.best_was) end off_pct,
  a.drop7_amt,
  case when a.drop_amt > 0 then round(a.drop_amt * 100.0 / (b.best_price + a.drop_amt), 1) end drop_pct,
  case when a.drop7_amt > 0 then round(a.drop7_amt * 100.0 / (b.best_price + a.drop7_amt), 1) end drop7_pct,
  (a.any_stock and a.days_tracked >= 7 and a.low30 is not null and b.best_price <= a.low30
   and (coalesce(a.med30, 0) > b.best_price or coalesce(a.high30, 0) > b.best_price)) is_low30,
  case when a.any_stock and a.days_tracked >= 7 and a.low30 is not null and b.best_price <= a.low30 and a.high30 > b.best_price
       then a.high30 - b.best_price end drop30_amt,
  case when a.any_stock and a.days_tracked >= 7 and a.low30 is not null and b.best_price <= a.low30 and a.high30 > b.best_price
       then round((a.high30 - b.best_price) * 100.0 / a.high30, 1) end drop30_pct
from best b join agg a using (key)
left join products p on b.key = 'p' || p.id;

create unique index site_item_key on site_item (key);
create index site_item_ptype on site_item (ptype, best_price);
create index site_item_search on site_item using gin (search_text gin_trgm_ops);
create index site_item_shops on site_item using gin (shops);
create index site_item_brand on site_item (brand_key);
create index site_item_drop on site_item (drop_pct desc nulls last, drop_amt desc nulls last) where drop_amt > 0;
create index site_item_drop7 on site_item (drop7_pct desc nulls last, drop7_amt desc nulls last) where drop7_amt > 0;
create index site_item_low30 on site_item (drop30_pct desc nulls last, drop30_amt desc nulls last) where is_low30;

-- Accountless price-drop alert subscribers (verified via 1-click email token).
create table if not exists alert_subscribers (
  id bigserial primary key,
  email text not null unique,
  lang text not null default 'en' check (lang in ('en', 'bn')),
  verified_at timestamptz,
  verify_token text unique,
  verify_sent_at timestamptz,
  verify_attempts int not null default 0,
  manage_token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists price_alerts (
  id bigserial primary key,
  subscriber_id bigint not null references alert_subscribers(id) on delete cascade,
  item_key text not null,
  product_id bigint references products(id) on delete set null,
  listing_id bigint references listings(id) on delete set null,
  target_price int check (target_price is null or target_price > 0),
  baseline_price int not null check (baseline_price > 0),
  was_in_stock boolean not null default true,
  last_notified_price int,
  last_notified_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'active', 'unsubscribed')),
  unsubscribe_token text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subscriber_id, item_key)
);

create index if not exists price_alerts_active_idx on price_alerts (subscriber_id) where status = 'active';
create index if not exists price_alerts_item_idx on price_alerts (item_key) where status = 'active';
