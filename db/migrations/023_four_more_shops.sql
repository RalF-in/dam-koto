-- Register 4 more lightweight Bangladeshi fixed-price shops + verified delivery fee for Fabrilife.
insert into public.shops (slug, name, base_url, active) values
  ('navanafurniture', 'Navana Furniture', 'https://www.navanafurniture.com', true),
  ('fabrilife',       'Fabrilife',        'https://fabrilife.com',           true),
  ('sailor',          'Sailor',           'https://sailor.clothing',         true),
  ('computervillage', 'Computer Village', 'https://www.computervillage.com.bd', true)
on conflict (slug) do update set
  name = excluded.name,
  base_url = excluded.base_url,
  active = true;

-- Verified delivery fee checked on Fabrilife's official delivery page on 2026-12-24.
insert into public.shop_delivery (shop_id, inside_dhaka, outside_dhaka, free_over, cod, cod_fee, verified, source_url, checked_on)
select s.id, 60, 100, null::int, true, 0, true, 'https://fabrilife.com/user-specification/our-deliverance', date '2026-12-24'
from public.shops s
where s.slug = 'fabrilife'
on conflict (shop_id) do update set
  inside_dhaka = excluded.inside_dhaka,
  outside_dhaka = excluded.outside_dhaka,
  free_over = excluded.free_over,
  cod = excluded.cod,
  cod_fee = excluded.cod_fee,
  verified = excluded.verified,
  source_url = excluded.source_url,
  checked_on = excluded.checked_on;
