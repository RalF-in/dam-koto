-- Visitors can report a wrong price or wrong info on one shop's listing (no accounts).
-- Kept tiny for the free database: one open row per listing and reason (a repeat report bumps n),
-- the web route refuses new rows past 3000 open ones, and scrapers/recheck.py deletes
-- checked rows after 30 days. recheck.py re-fetches the shop page of each open report,
-- saves the fresh price and closes the report with an outcome.
create table if not exists reports (
  id bigserial primary key,
  listing_id bigint not null references listings(id) on delete cascade,
  reason text not null check (reason in ('price', 'stock', 'product', 'other')),
  note text check (char_length(note) <= 300),
  seen_price int,         -- what the site showed when the report came in
  seen_stock boolean,
  n int not null default 1,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  checked_at timestamptz,
  outcome text check (outcome in ('changed', 'same', 'gone', 'error'))
);
create unique index if not exists reports_open on reports (listing_id, reason) where checked_at is null;
