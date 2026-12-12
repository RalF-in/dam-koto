# Dam Koto website

Next.js (App Router) on Cloudflare Workers through OpenNext, reading Neon Postgres over HTTP.

- `app/` pages: home (`/`), search (`/search`), categories (`/c/[group]`), product (`/p/[key]`), deals (`/deals`).
- `components/` the receipt and price-tag design, ported from `design/live-prototype.html`.
- `lib/` data access (`data.ts`), Bangla/Banglish search (`search.ts`), total cost (`cost.ts`), fake-discount check (`discount.ts`), strings in English and Bangla (`i18n.ts`).
- The site reads two materialized views, `site_listing` and `site_item` (`db/migrations/003_site.sql`), rebuilt after every nightly crawl and match by `scrapers/match.py`.

## Run locally

```bash
npm install
./scripts/local-db.sh          # synthetic data in a local Postgres
echo 'LOCAL_PG_URL=postgres://dk:dk@localhost:5432/dk' > .env.local
npm run build && npm start     # or npm run dev
npm test                       # search, cost and discount rules
```

## Deploy

Every push to `main` that touches `web/` runs `.github/workflows/deploy-web.yml`: tests, OpenNext build, `wrangler` deploy, the `DATABASE_URL` secret, then a smoke test of the live URL. It needs the repository secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `DATABASE_URL`.
