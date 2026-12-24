-- Register 6 lightweight, high-overlap Bangladeshi fixed-price shops + verified delivery fees where published.
insert into public.shops (slug, name, base_url, active) values
  ('gadgetandgear', 'Gadget & Gear', 'https://gadgetandgear.com', true),
  ('sundora',       'Sundora',       'https://sundora.com.bd',    true),
  ('ohsogo',        'Ohsogo',        'https://www.ohsogo.com',    true),
  ('ucc',           'UCC',           'https://www.ucc.com.bd',    true),
  ('rangsemart',    'Rangs eMart',   'https://rangsemart.com.bd', true),
  ('khaasfood',     'Khaas Food',    'https://www.khaasfood.com', true)
on conflict (slug) do update set
  name = excluded.name,
  base_url = excluded.base_url,
  active = true;

-- Verified delivery fees checked directly on official shipping pages on 2026-12-24.
insert into public.shop_delivery (shop_id, inside_dhaka, outside_dhaka, free_over, cod, cod_fee, verified, source_url, checked_on)
select s.id, v.inside_dhaka, v.outside_dhaka, v.free_over, v.cod, v.cod_fee, v.verified, v.source_url, date '2026-12-24'
from (values
  ('sundora', 75, 150, 5000, true, 0, true, 'https://sundora.com.bd/pages/delivery-information'),
  ('ohsogo',  70, 120, 1499, true, 0, true, 'https://www.ohsogo.com/pages/shipping-policy')
) as v(slug, inside_dhaka, outside_dhaka, free_over, cod, cod_fee, verified, source_url)
join public.shops s on s.slug = v.slug
on conflict (shop_id) do update set
  inside_dhaka = excluded.inside_dhaka,
  outside_dhaka = excluded.outside_dhaka,
  free_over = excluded.free_over,
  cod = excluded.cod,
  cod_fee = excluded.cod_fee,
  verified = excluded.verified,
  source_url = excluded.source_url,
  checked_on = excluded.checked_on;
