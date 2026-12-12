-- A price of 0 means the shop shows no price (price on request, or a broken listing).
-- Treat it as missing so these listings drop out of the site instead of showing ৳0 as cheapest.
create or replace function dk_price(regular int, sale int) returns int
language sql immutable as $$
  select case when sale > 0 and (regular is null or regular <= 0 or sale < regular) then sale
              else nullif(coalesce(nullif(regular, 0), nullif(sale, 0)), 0) end
$$;
