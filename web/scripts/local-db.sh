#!/usr/bin/env bash
# Build a local Postgres with synthetic prices for UI work (the sandbox cannot reach Neon).
# Needs a running Postgres and a superuser `dk` (password dk) owning database `dk`.
set -euo pipefail
cd "$(dirname "$0")/../.."
export PGPASSWORD=dk
P="psql -q -h localhost -U dk -v ON_ERROR_STOP=1"
$P -d postgres -c "drop database if exists dk" -c "create database dk"
for f in db/migrations/001_init.sql db/migrations/002_matching.sql web/scripts/seed-local.sql; do $P -d dk -f "$f"; done
for f in db/migrations/*.sql; do
  case "$f" in *001_init.sql|*002_matching.sql) continue;; esac
  $P -d dk -f "$f"
done
$P -d dk -c "insert into shop_delivery(shop_id,inside_dhaka,outside_dhaka,free_over) select id,60,120,case when slug='shajgoj' then 1500 end from shops on conflict (shop_id) do nothing"
echo "Local DB ready. Put LOCAL_PG_URL=postgres://dk:dk@localhost:5432/dk in web/.env.local"
