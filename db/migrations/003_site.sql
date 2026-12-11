-- Dam Koto website (M3): delivery rules, seller status, product types, and the
-- read models the website queries. The site never touches the raw tables on a
-- page view; it reads site_listing and site_item, refreshed after each nightly
-- crawl + match (see db/refresh_site.sql).

create extension if not exists pg_trgm;

alter table listings add column if not exists seller_status text;  -- authorized | importer | unstated (as stated by the shop)

create table if not exists shop_delivery (
  shop_id int primary key references shops(id),
  inside_dhaka int not null,        -- taka
  outside_dhaka int not null,
  free_over int,                    -- order total for free delivery, null = never free
  cod boolean not null default true,
  cod_fee int not null default 0,
  verified boolean not null default false,  -- false = our estimate, not yet checked on the shop's page
  source_url text,
  checked_on date
);

-- Product type from the title (and shop category path as a fallback).
-- Order matters: hair and body words win over generic skincare words.
create or replace function dk_type(title text, path text[]) returns text
language sql immutable as $$
  select case
    when p ~ '(jewel|undergarment|watch|kurta|clothing|bra\y|panty|saree|bag\y|wallet)' and t !~ '(lip|face|skin|hair|cream|serum)' then 'nonbeauty'
    when t ~ '(sun ?screen|sun ?block|sun (cream|stick|gel|milk|serum|lotion|fluid|essence)|uv (aqua|protect|essence|gel|milk)|spf ?\d)' then 'sunscreen'
    when t ~ '(shampoo)' then 'shampoo'
    when t ~ '(conditioner)' and t !~ 'lip' then 'conditioner'
    when t ~ '(hair|scalp|keratin|dandruff)' then 'haircare'
    when t ~ '(perfume|eau de|\yedp\y|\yedt\y|body mist|fragrance|attar|cologne|body spray)' then 'fragrance'
    when t ~ '(nail|cuticle)' then 'nails'
    when t ~ '(lip ?stick|lip ?gloss|lip ?balm|lip ?liner|lip ?tint|lip ?oil|lip ?stain|lip ?mask|lip ?cream|lip ?butter|lip ?scrub|\ylips?\y|lip ?care)' then 'lips'
    when t ~ '(mascara|eye ?liner|kajal|kohl|eye ?shadow|brow|lash|eye ?pencil)' then 'eyes'
    when t ~ '(foundation|concealer|primer|blush|bronzer|highlighter|bb cream|cc cream|setting (spray|powder)|compact|loose powder|face powder|contour|cushion)' then 'face_makeup'
    when t ~ '(body (lotion|wash|oil|butter|scrub|cream|gel|polish|serum|mist)|shower|soap|deodorant|deo\y|roll ?on|antiperspirant|hand (cream|wash)|foot|petroleum jelly|talc)' then 'body'
    when t ~ '(cleanser|face ?wash|facewash|cleansing|micellar|makeup remover|foaming|face ?foam)' then 'cleanser'
    when t ~ '(toner|essence|face mist|facial mist|astringent)' then 'toner'
    when t ~ '(serum|ampoule|\yniacinamide|retinol|vitamin c|hyaluronic|peptide)' then 'serum'
    when t ~ '(mask|sheet|peel|clay)' then 'mask'
    when t ~ '(eye cream|under ?eye|eye gel|eye serum)' then 'eyecare'
    when t ~ '(baby|kids)' then 'baby'
    when t ~ '(shav|beard|razor|trimmer|aftershave)' then 'men'
    when t ~ '(pad|napkin|tampon|tooth|sanitizer|wipes|menstrual|condom)' then 'personal'
    when t ~ '(moisturi[sz]|cream|lotion|gel|emulsion|sleeping)' then 'moisturizer'
    when p ~ 'makeup' then 'face_makeup'
    when p ~ '(skin|face)' then 'skincare'
    when p ~ 'hair' then 'haircare'
    when p ~ '(personal|mom|baby)' then 'personal'
    when p ~ 'men' then 'men'
    else 'other'
  end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;

-- Size from the title when the matcher has not parsed one: (value, unit) in ml, g or pcs.
create or replace function dk_size(title text) returns table(v numeric, u text)
language sql immutable as $$
  select case when m[2] in ('kg','l','ltr','litre','liter') then m[1]::numeric * 1000 else m[1]::numeric end,
         case when m[2] in ('ml','l','ltr','litre','liter') then 'ml'
              when m[2] in ('g','gm','gram','grams','kg','gr') then 'g'
              else 'pcs' end
  from (select regexp_match(lower(title), '(\d+(?:\.\d+)?)\s*(ml|ltr|litre|liter|l|gm|grams|gram|gr|g|kg|pcs|pieces|pads|sheets)\M')) r(m)
  where m is not null and m[1]::numeric > 0
$$;

create or replace function dk_price(regular int, sale int) returns int
language sql immutable as $$
  select case when sale > 0 and (regular is null or sale < regular) then sale else coalesce(regular, nullif(sale,0)) end
$$;

-- One row per live listing: latest price plus the history numbers the
-- deals feed and badges need. "Live" = seen within 3 days of the shop's last crawl.
drop materialized view if exists site_item;
drop materialized view if exists site_listing;
create materialized view site_listing as
with daily as (
  select distinct on (listing_id, taken_at::date)
         listing_id, taken_at::date d, dk_price(regular_price, sale_price) price, regular_price, in_stock
  from price_snapshots
  where taken_at > now() - interval '92 days'
  order by listing_id, taken_at::date, taken_at desc
), ranked as (
  select *, row_number() over (partition by listing_id order by d desc) rn from daily where price is not null
), hist as (
  select listing_id,
    count(*) days_tracked,
    min(d) first_day,
    min(price) filter (where d > current_date - 30) low30,
    percentile_disc(0.5) within group (order by price) filter (where d > current_date - 30) med30,
    max(price) filter (where rn = 2) prev_price,
    min(regular_price) filter (where d > current_date - 30) reg_min30
  from ranked group by listing_id
), latest as (
  select * from ranked where rn = 1
), live as (
  select l.* from listings l
  join (select shop_id, max(last_seen) m from listings group by shop_id) s on s.shop_id = l.shop_id
  where l.last_seen > s.m - interval '3 days'
)
select l.id, l.shop_id, sh.slug shop_slug, sh.name shop_name, l.url, l.title, l.brand, l.image_url,
  coalesce(l.size_value, sz.v) size_value, coalesce(l.size_unit, sz.u) size_unit,
  dk_type(l.title, l.shop_category_path) ptype,
  m.product_id,
  lt.price, case when lt.regular_price > lt.price then lt.regular_price end was,
  coalesce(lt.in_stock, true) in_stock, lt.d price_day,
  h.days_tracked, h.first_day, h.low30, h.med30, h.prev_price, h.reg_min30,
  l.seller_status,
  (l.attributes->>'free_shipping')::boolean free_shipping
from live l
join shops sh on sh.id = l.shop_id
join latest lt on lt.listing_id = l.id
join hist h on h.listing_id = l.id
left join matches m on m.listing_id = l.id
left join lateral dk_size(l.title) sz on true;

create unique index site_listing_id on site_listing (id);
create index site_listing_product on site_listing (product_id);
create index site_listing_ptype on site_listing (ptype);

-- One row per thing a visitor can open: a matched product (2+ shops or one)
-- or an unmatched listing. key = 'p<product id>' or 'l<listing id>'.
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
         string_agg(distinct lower(title), ' ') titles
  from g group by key
)
select b.key, coalesce(p.name, b.title) name, coalesce(nullif(b.brand,''), p.brand) brand, b.ptype,
  coalesce(p.size_value, b.size_value) size_value, coalesce(p.size_unit, b.size_unit) size_unit,
  b.best_listing, b.best_shop, b.best_price, b.best_was, b.image_url,
  a.shop_count, a.any_stock, a.drop_amt, greatest(a.saving, 0) saving, a.low30, a.days_tracked,
  case when coalesce(p.size_value, b.size_value) > 0 and coalesce(p.size_unit, b.size_unit) in ('ml','g')
       then round(b.best_price * 100.0 / coalesce(p.size_value, b.size_value), 2)
       when coalesce(p.size_value, b.size_value) > 0 then round(b.best_price * 1.0 / coalesce(p.size_value, b.size_value), 2) end per_unit,
  lower(coalesce(b.brand,'') || ' ' || coalesce(p.name,'') || ' ' || a.titles) search_text
from best b join agg a using (key)
left join products p on b.key = 'p' || p.id;

create unique index site_item_key on site_item (key);
create index site_item_ptype on site_item (ptype, best_price);
create index site_item_search on site_item using gin (search_text gin_trgm_ops);
