-- Duper Mart schema v1. Category-generic: cosmetics first, any product type later.
create table shops (
  id serial primary key,
  slug text unique not null,
  name text not null,
  base_url text not null,
  active boolean not null default true
);

create table categories (
  id serial primary key,
  parent_id int references categories(id),
  slug text unique not null,
  name text not null,
  attribute_schema jsonb not null default '{}'  -- which attributes this category shows and compares
);

-- one row per product on one shop
create table listings (
  id bigserial primary key,
  shop_id int not null references shops(id),
  url text unique not null,
  sku text,
  title text not null,
  brand text,
  category_id int references categories(id),
  shop_category_path text[],
  image_url text,
  description_excerpt text,
  attributes jsonb not null default '{}',
  raw jsonb,                       -- full original record
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create table price_snapshots (
  id bigserial primary key,
  listing_id bigint not null references listings(id),
  taken_at timestamptz not null default now(),
  regular_price int,               -- integer taka
  sale_price int,
  in_stock boolean
);
create index on price_snapshots (listing_id, taken_at desc);

-- our canonical product, shown on the site
create table products (
  id bigserial primary key,
  category_id int references categories(id),
  brand text,
  name text not null,
  size_value numeric,
  size_unit text,
  attributes jsonb not null default '{}'
);

create table matches (
  listing_id bigint primary key references listings(id),
  product_id bigint not null references products(id),
  confidence real,
  confirmed_by text,               -- 'human' or 'auto'
  confirmed_at timestamptz
);
