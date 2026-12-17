-- Phase 2 data correctness:
-- 1. Deactivate non-Bangladesh INR storefronts (gulbhahar.com, nymistore.com) and require shops.active in site_listing.
-- 2. Seed verified per-shop delivery fees from each shop's official shipping/delivery page (plus Shwapno's 1,500 BDT
--    free-shipping threshold, marked unverified until its base fee is published).
-- 3. Set seller_status = 'authorized' for official first-party brand storefronts selling their own brand.

insert into shops(slug, name, base_url, active) values
  ('shajgoj', 'Shajgoj', 'https://shop.shajgoj.com', true),
  ('beautybooth', 'Beautybooth BD', 'https://beautybooth.com.bd', true),
  ('koreanshop', 'Korean Shop BD', 'https://koreanshopbd.com', true),
  ('rupchorcha', 'Rupchorcha', 'https://rupchorcha.com', true),
  ('shwapno', 'Shwapno', 'https://www.shwapno.com', true),
  ('yellow', 'Yellow', 'https://www.yellowclothing.net', true),
  ('kaykraft', 'Kay Kraft', 'https://www.kaykraft.com', true),
  ('lereve', 'Le Reve', 'https://www.lerevecraze.com', true),
  ('dorjibari', 'Dorjibari', 'https://dorjibari.com.bd', true),
  ('lottobd', 'Lotto', 'https://www.lottobd.com', true),
  ('diamu', 'Diamu', 'https://diamu.com.bd', true),
  ('smartbd', 'Smart Technologies', 'https://smartbd.com', true),
  ('otobi', 'Otobi', 'https://otobi.com', true),
  ('organiconline', 'Organic Online BD', 'https://organiconline.com.bd', true),
  ('koreanmartbd', 'Korean Mart BD', 'https://koreanmartbd.com', true),
  ('akhtar', 'Akhtar Furniture', 'https://akhtar.com.bd', true),
  ('casio', 'Japan Timepiece (Casio)', 'https://casio.com.bd', true),
  ('hatil', 'Hatil', 'https://hatil.com', true),
  ('ministerbd', 'Minister Hi-Tech', 'https://ministerbd.com', true),
  ('gulbhahar', 'Gulbhahar', 'https://www.gulbhahar.com', false),
  ('nymistore', 'Nymi Store', 'https://www.nymistore.com', false)
on conflict (slug) do nothing;

-- Non-BD storefronts priced in INR (Delhi / India): hide from the Bangladesh site.
update shops set active = false where slug in ('gulbhahar', 'nymistore');

-- Verified delivery charges collected from each shop's official delivery/shipping page on 2026-12-17.
-- Shops without a published flat fee stay absent (or verified = false) so the UI estimate note stays accurate.
insert into shop_delivery (shop_id, inside_dhaka, outside_dhaka, free_over, cod, cod_fee, verified, source_url, checked_on)
select s.id, v.inside_dhaka, v.outside_dhaka, v.free_over, v.cod, v.cod_fee, v.verified, v.source_url, date '2026-12-17'
from (values
  ('shajgoj',       79, 119, null::int, true, 0, true,  'https://shop.shajgoj.com/shipping-delivery'),
  ('beautybooth',   60, 150, null::int, true, 0, true,  'https://beautybooth.com.bd/page/privacypolicy'),
  ('koreanshop',    80, 150, null::int, true, 0, true,  'https://koreanshopbd.com/shipping-and-delivery'),
  ('rupchorcha',    60, 120, 1599,      true, 0, true,  'https://rupchorcha.com/policies/shipping-policy'),
  ('koreanmartbd',  60, 120, null::int, true, 0, true,  'https://koreanmartbd.com/'),
  ('yellow',         0,   0, null::int, true, 0, true,  'https://www.yellowclothing.net/policies/shipping-policy'),
  ('kaykraft',     100, 100, null::int, true, 0, true,  'https://www.kaykraft.com/shipping-delivery/'),
  ('lottobd',       60, 120, null::int, true, 0, true,  'https://www.lottobd.com/apps/custom/checkout'),
  ('diamu',         60, 100, 10000,     true, 0, true,  'https://diamu.com.bd/delivery-method-fastest-shipping/'),
  ('smartbd',       80, 170, null::int, true, 0, true,  'https://smartbd.com/delivery-information/'),
  ('casio',         60, 110, null::int, true, 0, true,  'https://casio.com.bd/pages/delivery'),
  ('organiconline', 75,  90, null::int, true, 0, true,  'https://organiconline.com.bd/delivery-system/'),
  ('shwapno',       60, 120, 1500,      true, 0, false, 'https://www.shwapno.com/')
) as v(slug, inside_dhaka, outside_dhaka, free_over, cod, cod_fee, verified, source_url)
join shops s on s.slug = v.slug
on conflict (shop_id) do update set
  inside_dhaka = excluded.inside_dhaka,
  outside_dhaka = excluded.outside_dhaka,
  free_over = excluded.free_over,
  cod = excluded.cod,
  cod_fee = excluded.cod_fee,
  verified = excluded.verified,
  source_url = excluded.source_url,
  checked_on = excluded.checked_on;

-- First-party brand storefronts selling their own brand.
update listings set seller_status = 'authorized'
where shop_id in (
  select id from shops where slug in (
    'yellow', 'kaykraft', 'lereve', 'dorjibari', 'lottobd', 'hatil', 'otobi', 'akhtar', 'ministerbd'
  )
) and seller_status is null;

-- Rebuild site_listing and site_item so deactivated shops (shops.active = false) are excluded cleanly
-- and do not affect the 7-day active-shop window.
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
  (l.attributes->>'free_shipping')::boolean free_shipping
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
         max(prev_price - price) filter (where prev_price > price) drop_amt,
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
  case when b.best_was > b.best_price then round((b.best_was - b.best_price) * 100.0 / b.best_was) end off_pct
from best b join agg a using (key)
left join products p on b.key = 'p' || p.id;

create unique index site_item_key on site_item (key);
create index site_item_ptype on site_item (ptype, best_price);
create index site_item_search on site_item using gin (search_text gin_trgm_ops);
create index site_item_shops on site_item using gin (shops);
create index site_item_brand on site_item (brand_key);
