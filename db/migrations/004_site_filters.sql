-- Filters on the website: which shops sell each item, which have it on sale,
-- a normalized brand key and the discount percent. Rebuilds site_item only.
drop materialized view if exists site_item;
create materialized view site_item as
with g as (
  select coalesce('p' || product_id, 'l' || id) key, * from site_listing where ptype <> 'nonbeauty'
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
