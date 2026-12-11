alter table listings
  add column size_value numeric,
  add column size_unit text,
  add column pack_count int,
  add column brand_norm text,
  add column title_clean text;
create index listings_brand_norm_idx on listings (brand_norm);

-- pairs proposed by the matcher; 'auto' and 'review' pairs wait for a human unless auto-accepted
create table match_candidates (
  listing_a bigint not null references listings(id),
  listing_b bigint not null references listings(id),
  score real not null,
  status text not null,            -- auto | review | confirmed | rejected
  reason text,
  created_at timestamptz not null default now(),
  primary key (listing_a, listing_b)
);
