-- More categories: electronics, home & furniture, books, groceries. dk_xtype() gives each listing a product type
-- (same idea as dk_type for cosmetics and dk_ctype for clothing); the read models call it for any other category.
create or replace function dk_xtype(cat text, title text, path text[]) returns text
language sql immutable as $$
  select case cat
  when 'electronics' then case
    when t ~ '(smart ?phone|mobile phone|\yiphone|galaxy [a-z]?\d|redmi|poco|realme|oneplus|\yvivo\y|oppo|infinix|tecno|itel|symphony|feature phone)' or p ~ '(smartphone|mobile phone|feature phone)' then 'phone'
    when t ~ '(laptop|notebook|macbook|chromebook|thinkpad|ideapad|vivobook|zenbook|\ymsi\y.*(gf|katana|modern|thin))' or p ~ '(laptop|notebook)' then 'laptop'
    when t ~ '(\ytablet|\yipad|galaxy tab|redmi pad)' then 'tablet'
    when t ~ '(smart ?watch|fitness band|smart band|\ywatch\y)' then 'wearable'
    when t ~ '(\ytv\y|television|smart tv|android tv|\yled tv)' or p ~ '(television|\ytv\y)' then 'tv'
    when t ~ '(monitor|\ydisplay\y)' or p ~ 'monitor' then 'monitor'
    when t ~ '(headphone|earphone|earbud|airpod|headset|speaker|soundbar|neckband|microphone|\ymic\y|buds|home theater)' or p ~ '(headphone|earphone|speaker|audio)' then 'audio'
    when t ~ '(camera|dslr|gopro|webcam|cctv|dash ?cam|lens|drone|tripod)' or p ~ '(camera|cctv)' then 'camera'
    when t ~ '(gaming|gamepad|joystick|controller|playstation|\yps[45]\y|xbox|nintendo|console)' or p ~ 'gaming' then 'gaming'
    when t ~ '(router|modem|wifi|wi-fi|access point|\ynetwork|switch|\ylan\y|ethernet|extender|\yonu\y|\yolt\y|tp-link|mercusys)' or p ~ '(router|network)' then 'networking'
    when t ~ '(printer|toner|cartridge|scanner|\yink\y|projector|photocopier)' or p ~ '(printer|projector)' then 'printer'
    when t ~ '(\yssd\y|\yhdd\y|hard ?disk|pen ?drive|flash drive|memory card|micro ?sd|portable drive|\ynvme\y|external drive)' or p ~ '(storage|memory card)' then 'storage'
    when t ~ '(processor|motherboard|graphics card|\ygpu\y|\yram\y|desktop|casing|cabinet|power supply|\ypsu\y|cooler|cpu|ryzen|core i[3579]|geforce|radeon|all.in.one|desktop pc|mini pc)' or p ~ '(component|processor|motherboard|desktop|graphics)' then 'pc'
    when t ~ '(refrigerator|\yfridge|freezer|air ?condition|\yac\y|washing machine|microwave|oven|rice cooker|blender|\yfan\y|\yiron\y|geyser|water heater|vacuum|air fryer|cooker|induction|kettle|toaster|juicer|chimney|hob|purifier|dispenser|heater|cooler|humidifier|trimmer|shaver|hair dryer|straightener)' or p ~ '(appliance|refrigerator|air condition)' then 'appliance'
    when t ~ '(charger|cable|adapter|adaptor|power ?bank|\ycase\y|cover|screen protector|glass protector|stand|holder|\yhub\y|mouse|keyboard|\yusb\y|\yhdmi\y|bag|sleeve|stylus|cleaner|ups\y|stabilizer|battery|extension|socket|plug|gimbal)' or p ~ '(accessor|charger|cable|power bank|mouse|keyboard)' then 'e_accessories'
    else 'electronics_other' end
  when 'home' then case
    when t ~ '(sofa|couch|settee|recliner|\ybed\y|bunk|mattress|wardrobe|almirah|cupboard|dressing|bedside|cabinet|shoe rack|shelf|bookcase|rack\y|\ytable\y|\ychair\y|stool|desk|bench|\ydiwan)' or p ~ '(furniture|sofa|bedroom|living|dining|office)' then 'furniture'
    when t ~ '(curtain|carpet|\yrug\y|bed ?sheet|bedsheet|pillow|cushion|blanket|quilt|comforter|towel|duvet|mat\y)' or p ~ '(bedding|curtain|textile|carpet)' then 'bedding'
    when t ~ '(pan\y|pot\y|cookware|dinner set|plate|\ycup\y|\ymug\y|glass\y|bowl|knife|cutlery|spoon|lunch box|tiffin|casserole|storage box|container|bottle|flask|kitchen|jar\y|utensil|tray|kettle|thermos|hot ?pot)' or p ~ '(kitchen|cookware|dinnerware|tableware)' then 'kitchen'
    when t ~ '(lamp|light\y|chandelier|bulb|\yled\y|candle|lantern)' or p ~ 'light' then 'lighting'
    when t ~ '(vase|frame|wall|clock|decor|showpiece|artificial|plant|mirror|ornament|statue|sculpture|painting|canvas|flower)' or p ~ '(decor|art\y|gift)' then 'decor'
    else 'home_other' end
  when 'books' then case
    when t ~ '(novel|উপন্যাস|story|fiction|thriller|romance|poetry|কবিতা|গল্প)' then 'fiction'
    when t ~ '(class|ssc|hsc|admission|bcs|guide|textbook|job|question|exam|ielts|gre\y|math|physics|chemistry|biology|english grammar)' or p ~ '(academic|admission|job|exam|text|education)' then 'academic'
    when t ~ '(kids|children|শিশু|rhyme|alphabet|coloring|colouring|comic)' or p ~ '(children|kids)' then 'kids_books'
    else 'books_other' end
  when 'grocery' then case
    when t ~ '(rice|\ychal\y|atta|flour|maida|\ydal\y|lentil|sugar|salt|oil\y|ghee|spice|masala|turmeric|chili|chilli|cumin|noodles|pasta|semolina|suji|oats|cereal|honey|jam\y|sauce|ketchup|pickle|vinegar)' or p ~ '(staple|cooking|spice|oil|rice|dal)' then 'staples'
    when t ~ '(biscuit|chips|chocolate|candy|snack|cookie|cracker|nuts|dates|wafer|popcorn|namkeen|chanachur|cake|bar\y)' or p ~ '(snack|biscuit|confection)' then 'snacks'
    when t ~ '(juice|drink|soda|cola|water\y|tea\y|coffee|milk|energy|squash|syrup|lassi|cordial)' or p ~ '(beverage|drink|tea|coffee)' then 'drinks'
    when t ~ '(butter|cheese|yogh?urt|\ydoi\y|cream|egg|paneer|curd|mishti)' or p ~ '(dairy|egg)' then 'dairy'
    when t ~ '(chicken|beef|mutton|fish|prawn|shrimp|meat|sausage|nugget|frozen|kebab|salmon|hilsa|ilish)' or p ~ '(meat|fish|frozen|seafood)' then 'meat_fish'
    when t ~ '(vegetable|fruit|potato|onion|tomato|apple\y|banana|mango|orange|grape|garlic|ginger|salad|leaf|spinach)' or p ~ '(fresh|vegetable|fruit)' then 'fresh'
    when t ~ '(detergent|soap\y|cleaner|dish|tissue|toilet|bleach|harpic|vim\y|mop|broom|garbage|napkin|diaper|air freshener|insect|mosquito|phenyl|surf\y|wheel)' or p ~ '(household|cleaning|laundry|home care)' then 'household'
    else 'grocery_other' end
  else 'other' end
  from (select lower(coalesce(title,'')) t, lower(coalesce(array_to_string(path,' '),'')) p) x
$$;

drop materialized view if exists site_item;
drop materialized view if exists site_listing;
create materialized view site_listing as
with lod as (
  select distinct on (listing_id, taken_at::date)
         listing_id, taken_at::date d, dk_price(regular_price, sale_price) price, regular_price, in_stock
  from price_snapshots
  order by listing_id, taken_at::date, taken_at desc
), spans as (
  -- A snapshot row now means "the price changed". It holds until the next change, or until the listing was last seen.
  select s.listing_id, s.d, s.price, s.regular_price, s.in_stock,
         case when s.nd is null then greatest(s.ls, s.d) else s.nd - 1 end e
  from (select lod.*, lead(lod.d) over (partition by lod.listing_id order by lod.d) nd, l.last_seen::date ls
        from lod join listings l on l.id = lod.listing_id) s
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
  select l.* from listings l
  join (select shop_id, max(last_seen) m from listings group by shop_id) s on s.shop_id = l.shop_id
  where l.last_seen > s.m - interval '3 days'
)
select l.id, l.shop_id, sh.slug shop_slug, sh.name shop_name, l.url, l.title, l.brand, l.image_url,
  coalesce(l.size_value, sz.v) size_value, coalesce(l.size_unit, sz.u) size_unit,
  case cat.slug when 'clothing' then dk_ctype(l.title, l.shop_category_path) when 'cosmetics' then dk_type(l.title, l.shop_category_path) else dk_xtype(cat.slug, l.title, l.shop_category_path) end ptype,
  m.product_id,
  lt.price, case when lt.regular_price > lt.price then lt.regular_price end was,
  coalesce(lt.in_stock, true) in_stock, lt.d price_day,
  h.days_tracked, h.first_day, h.low30, h.med30, h.prev_price, h.reg_min30,
  l.seller_status,
  (l.attributes->>'free_shipping')::boolean free_shipping
from live l
join shops sh on sh.id = l.shop_id
left join categories cat on cat.id = l.category_id
join latest lt on lt.listing_id = l.id
join hist h on h.listing_id = l.id
left join matches m on m.listing_id = l.id
left join lateral dk_size(l.title) sz on true;

create unique index site_listing_id on site_listing (id);
create index site_listing_product on site_listing (product_id);
create index site_listing_ptype on site_listing (ptype);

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
