-- Automated database self-optimization:
-- 1. Leave headroom on listings pages (fillfactor = 85) so nightly last_seen refreshes use HOT updates
--    instead of bloating indexes, and tune autovacuum on high-churn tables.
-- 2. Add foreign-key support indexes so pruning dead listings/products stays fast.
-- 3. Add reusable public.dk_prune_old_data(...) for routine retention cleanup:
--    - 365 days of price-change history (+1 older baseline per listing)
--    - dead listings unseen for 60+ days on actively crawling shops, plus deactivated shops
--    - orphan products, closed reports (30d), unsubscribed alerts (30d), abandoned signups (14d), raw payloads

-- 1. Storage & autovacuum tuning (transaction-safe DDL; VACUUM runs outside migrations in ops_check.py).
alter table public.listings set (
  fillfactor = 85,
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.05
);
alter table public.match_candidates set (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.05
);
alter table public.price_snapshots set (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.05
);

-- 2. Foreign-key support indexes for fast cascading/child deletes during pruning.
create index if not exists match_candidates_listing_b_idx on public.match_candidates (listing_b);
create index if not exists matches_product_id_idx on public.matches (product_id);
create index if not exists reports_listing_id_idx on public.reports (listing_id);
create index if not exists price_alerts_listing_id_idx on public.price_alerts (listing_id) where listing_id is not null;
create index if not exists price_alerts_product_id_idx on public.price_alerts (product_id) where product_id is not null;

-- 3. Reusable maintenance function.
create or replace function public.dk_prune_old_data(
  snapshot_days int default 365,
  stale_listing_days int default 60,
  report_days int default 30,
  unsubscribed_alert_days int default 30
) returns table (
  pruned_listings int,
  pruned_products int,
  pruned_candidates int,
  pruned_snapshots int,
  pruned_reports int,
  pruned_alerts int,
  cleared_raw int
)
language plpgsql
as $$
declare
  v_stale_ids bigint[] := '{}'::bigint[];
  v_listings int := 0;
  v_products int := 0;
  v_candidates int := 0;
  v_snap_from_listings int := 0;
  v_snap_extra int := 0;
  v_snapshots int := 0;
  v_reports int := 0;
  v_alerts int := 0;
  v_raw int := 0;
begin
  if snapshot_days < 30 then
    raise exception 'snapshot_days must be >= 30';
  end if;
  if stale_listing_days < 7 then
    raise exception 'stale_listing_days must be >= 7';
  end if;

  -- Step A: dead listings (deactivated shops, or unseen past stale_listing_days on actively crawling shops).
  -- The fresh_7d guard protects a stalled/broken active shop from being wiped if recheck.py bumps 1 listing.
  with shop_latest as (
    select
      shop_id,
      max(last_seen) as max_seen,
      count(*)::int as total_cnt,
      count(*) filter (where last_seen >= now() - interval '7 days')::int as fresh_7d
    from public.listings
    group by shop_id
  )
  select coalesce(array_agg(l.id), '{}'::bigint[])
    into v_stale_ids
  from public.listings l
  join public.shops s on s.id = l.shop_id
  join shop_latest sl on sl.shop_id = l.shop_id
  where (not s.active)
     or (
       sl.fresh_7d >= least(20, greatest(1, sl.total_cnt / 2))
       and l.last_seen < now() - make_interval(days => stale_listing_days)
       and l.last_seen < sl.max_seen - make_interval(days => stale_listing_days)
     );

  if coalesce(array_length(v_stale_ids, 1), 0) > 0 then
    delete from public.match_candidates
    where listing_a = any(v_stale_ids) or listing_b = any(v_stale_ids);
    get diagnostics v_candidates = row_count;

    delete from public.matches
    where listing_id = any(v_stale_ids);

    delete from public.price_snapshots
    where listing_id = any(v_stale_ids);
    get diagnostics v_snap_from_listings = row_count;

    delete from public.listings
    where id = any(v_stale_ids);
    get diagnostics v_listings = row_count;
  end if;

  -- Step B: orphan canonical products with no remaining matched listings.
  delete from public.products p
  where not exists (select 1 from public.matches m where m.product_id = p.id);
  get diagnostics v_products = row_count;

  -- Step C: trim intermediate price snapshots older than snapshot_days while keeping 1 baseline per listing.
  with ranked as (
    select id,
           row_number() over (partition by listing_id order by taken_at desc, id desc) as rn
    from public.price_snapshots
    where taken_at < now() - make_interval(days => snapshot_days)
  )
  delete from public.price_snapshots ps
  using ranked r
  where ps.id = r.id and r.rn > 1;
  get diagnostics v_snap_extra = row_count;
  v_snapshots := v_snap_from_listings + v_snap_extra;

  -- Step D: closed or reviewed visitor reports older than report_days.
  delete from public.reports
  where checked_at < now() - make_interval(days => report_days)
    and (reviewed_at is not null or outcome in ('changed', 'gone'));
  get diagnostics v_reports = row_count;

  -- Step E: old unsubscribed alerts and abandoned unverified signups (cascades pending alerts).
  delete from public.price_alerts
  where status = 'unsubscribed'
    and updated_at < now() - make_interval(days => unsubscribed_alert_days);
  get diagnostics v_alerts = row_count;

  delete from public.alert_subscribers
  where verified_at is null
    and created_at < now() - interval '14 days';

  -- Step F: clear any leftover raw payloads.
  update public.listings
  set raw = null
  where raw is not null;
  get diagnostics v_raw = row_count;

  return query select v_listings, v_products, v_candidates, v_snapshots, v_reports, v_alerts, v_raw;
end;
$$;
