-- Local development data only. Synthetic prices over 60 days so the price
-- history, 30-day low, fake-discount and deals features have something to show.
-- Run after db/migrations/001 and 002 (see scripts/local-db.sh).
insert into shops(slug,name,base_url) values
 ('shajgoj','Shajgoj','https://shop.shajgoj.com'),
 ('beautybooth','Beautybooth BD','https://beautybooth.com.bd'),
 ('pixie','Pixie La Bella','https://pixielabellabangladesh.com'),
 ('koreanshop','Korean Shop BD','https://koreanshopbd.com')
on conflict do nothing;
insert into categories(slug,name) values ('cosmetics','Cosmetics & Beauty') on conflict do nothing;

create temp table seed(brand text, name text, size text, base int, shops text[], path text);
insert into seed values
 ('Cetaphil','Gentle Skin Cleanser','250ml',1450,'{shajgoj,beautybooth,pixie}','Skin'),
 ('Simple','Refreshing Facial Wash','150ml',690,'{shajgoj,beautybooth}','Skin'),
 ('Biore','UV Aqua Rich Watery Essence SPF50+','50g',1290,'{shajgoj,beautybooth,koreanshop}','Skin'),
 ('Neutrogena','Ultra Sheer Dry-Touch Sunscreen SPF50+','88ml',1590,'{shajgoj,pixie}','Skin'),
 ('The Ordinary','Niacinamide 10% + Zinc 1%','30ml',1350,'{shajgoj,beautybooth}','Skin'),
 ('Garnier','Bright Complete Vitamin C Serum','30ml',620,'{shajgoj,beautybooth,pixie}','Skin'),
 ('Maybelline','SuperStay Matte Ink Lipstick','5ml',1150,'{shajgoj,beautybooth,pixie}','Makeup'),
 ('L''Oreal','Color Riche Matte Lipstick','4g',1450,'{beautybooth}','Makeup'),
 ('Maybelline','Fit Me Matte + Poreless Foundation','30ml',1250,'{shajgoj,beautybooth,pixie}','Makeup'),
 ('TRESemme','Keratin Smooth Shampoo','580ml',890,'{shajgoj,pixie}','Hair'),
 ('L''Oreal','Extraordinary Oil Hair Serum','100ml',1390,'{shajgoj}','Hair'),
 ('COSRX','Advanced Snail 96 Mucin Power Essence','100ml',1650,'{shajgoj,beautybooth,koreanshop}','Skin'),
 ('COSRX','Low pH Good Morning Gel Cleanser','150ml',990,'{shajgoj,beautybooth,koreanshop}','Skin'),
 ('Some By Mi','AHA BHA PHA 30 Days Miracle Toner','150ml',1450,'{beautybooth,koreanshop}','Skin'),
 ('Skin1004','Madagascar Centella Hyalu-Cica Water-Fit Sun Serum','50ml',1590,'{shajgoj,beautybooth,koreanshop}','Skin'),
 ('Vaseline','Gluta-Hya Serum Burst Body Lotion','300ml',890,'{shajgoj,pixie}','Personal care'),
 ('Nivea','Soft Light Moisturising Cream','100ml',520,'{shajgoj,beautybooth,pixie}','Skin'),
 ('Ponds','Bright Beauty Face Wash','100g',320,'{shajgoj,pixie}','Skin'),
 ('Sunsilk','Lusciously Thick & Long Shampoo','170ml',260,'{shajgoj,beautybooth}','Hair'),
 ('Lakme','Eyeconic Kajal','0.35g',450,'{shajgoj,beautybooth}','Makeup'),
 ('Maybelline','Lash Sensational Mascara','9.5ml',1290,'{shajgoj,pixie}','Makeup'),
 ('Swiss Beauty','Liquid Concealer 03 Light Moyen','6g',380,'{shajgoj,beautybooth}','Makeup'),
 ('Minimalist','Multi-Peptides 10% Face Serum','30ml',1250,'{shajgoj,beautybooth}','Skin'),
 ('Garnier','Micellar Cleansing Water','125ml',450,'{shajgoj,beautybooth,pixie}','Skin'),
 ('Beauty of Joseon','Relief Sun Rice + Probiotics SPF50+','50ml',1450,'{beautybooth,koreanshop}','Skin'),
 ('Dove','Intense Repair Conditioner','180ml',420,'{shajgoj}','Hair'),
 ('Victoria''s Secret','Bare Vanilla Body Mist','250ml',2900,'{shajgoj,pixie}','Fragrance'),
 ('Essence','Gel Nail Colour 01','8ml',350,'{shajgoj}','Makeup'),
 ('Laneige','Lip Sleeping Mask Berry','20g',2450,'{beautybooth,koreanshop}','Skin'),
 ('Senora','Confidence Heavy Flow 16 Pads','16pcs',220,'{shajgoj}','Personal care');

do $$
declare r record; s text; i int := 0; lid bigint; pid bigint; d int; price int; reg int; sid int; nshops int;
begin
  for r in select * from seed loop
    i := i + 1; nshops := array_length(r.shops,1); pid := null;
    if nshops > 1 then
      insert into products(category_id,brand,name) values (1, r.brand, r.brand||' '||r.name||' '||r.size) returning id into pid;
    end if;
    foreach s in array r.shops loop
      select id into sid from shops where slug=s;
      insert into listings(shop_id,url,title,brand,category_id,shop_category_path,image_url)
        values (sid, 'https://example.test/'||s||'/'||i, r.brand||' '||r.name||' ('||r.size||')', r.brand, 1, array[r.path], null)
        returning id into lid;
      if pid is not null then insert into matches values (lid, pid, 0.97, 'auto', now()); end if;
      reg := round(r.base * 1.18 / 10) * 10;
      for d in reverse 59..0 loop
        price := r.base + ((hashtext(s||i||(d/9)) % 7) * 10) + (case when s='beautybooth' then -40 when s='pixie' then 30 else 0 end);
        -- item 5 and 12: shop inflated the "regular" price two weeks ago, then put it "on sale"
        if i in (5,12) and s='shajgoj' then
          insert into price_snapshots(listing_id,taken_at,regular_price,sale_price,in_stock)
            values (lid, now() - make_interval(days => d), case when d > 14 then r.base else round(r.base*1.4/10)*10 end, case when d > 14 then null else r.base end, true);
        else
          if d = 0 and i % 3 = 0 then price := price - 60;
          elsif d <= 3 and i % 5 = 0 then price := price - 80; end if;  -- dropped today or earlier this week
          insert into price_snapshots(listing_id,taken_at,regular_price,sale_price,in_stock)
            values (lid, now() - make_interval(days => d), reg, price, not (i = 9 and s = 'pixie'));
        end if;
      end loop;
    end loop;
  end loop;
end $$;
update listings set last_seen = now();
