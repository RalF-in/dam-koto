-- Daily aggregate outbound click counter per shop (zero PII, <10 KB/year).
create table if not exists outbound_clicks (
  day date not null default ((now() at time zone 'Asia/Dhaka')::date),
  shop_id int not null references shops(id) on delete cascade,
  clicks int not null default 1,
  primary key (day, shop_id)
);
