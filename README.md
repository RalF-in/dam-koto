# Dam Koto (দাম কত)

**Who has it cheapest today?** Dam Koto compares prices across fixed-price online shops in Bangladesh — covering cosmetics, clothing, shoes, watches, electronics, home appliances, furniture, and groceries. Search in English, Bangla or Banglish, see every shop's price side by side with delivery included, and check whether a "sale" is real.

**Live site:** https://dam-koto.dam-koto-bd.workers.dev

![Dam Koto home page on desktop and on a phone](docs/img/screenshot.jpg)

## What it does

- **Compare one product across 32 active shops in Bangladesh.** Covers cosmetics (Shajgoj, Beautybooth BD, Pixie La Bella, Korean Shop BD, Rupchorcha, Arogga, Korean Mart BD), clothing, shoes & watches (Yellow, Bata, Kay Kraft, Le Reve, Dorjibari, Lotto, Japan Timepiece / Casio, Watch Shop BD), electronics & appliances (Star Tech, Ryans Computers, Apple Gadgets, Ultra Technology, Binary Logic, Diamu, Smart Technologies, Dazzle, Transcom Digital, Minister Hi-Tech), home & furniture (Hatil, Otobi, Akhtar Furniture), and groceries (Shwapno, Big Basket BD, Organic Online BD, Organic Farming BD). Ranked by shop price or total cost for Inside Dhaka / Outside Dhaka, cash on delivery or online.
- **Fake-discount check.** Flags a sale where the price was raised shortly before the discount, using stored price history.
- **Price history.** Change-only price snapshots are kept from every nightly crawl, so each product page shows how prices moved.
- **Bangla, English and Banglish search**, tolerant of typos ("sunscrin", "lipstik", "ফেসওয়াশ").
- **Deals feed and price per ml or gram**, so different sizes can be compared fairly.
- **Wrong-price reporting with a re-check bot.** Visitors can flag wrong prices or stock; an automated job re-checks reported pages every 6 hours and updates the site if the price changed.
- **Save and compare.** Keep a saved list on your device and put several products side by side. Light and dark receipt-and-glass look.
- Every price links back to the shop's own page. Dam Koto never sells anything.

Scope: fixed-price branded retailers in Bangladesh (BDT) only. No bargaining markets, no Facebook scraping.

## How it works

```
Shop sites ──► nightly crawlers ──► Neon Postgres ──► matcher ──► materialized views ──► Next.js site
 (public pages,   GitHub Actions,     listings +        groups the    site_listing,        Cloudflare Workers
  robots.txt OK)  Python              price history     same product  site_item            (OpenNext)
                                                        across shops
```

1. **Crawl.** `scrapers/` has one module per shop (sitemap plus JSON-LD, or the shop's own Shopify or WooCommerce feed). `.github/workflows/crawl.yml` runs them every night at 04:00 Dhaka time, politely and under each shop's `robots.txt`. Prices are normalized to whole taka (non-BDT currencies are rejected) and stored with change-only snapshots.
2. **Match.** `scrapers/match.py` pairs listings that are the same product across compatible categories by brand, size, numbers, and name. Risky pairs go to a review queue instead of being merged.
3. **Publish & Re-check.** After each crawl, `db/refresh_site.sql` refreshes the two materialized views (`site_listing`, `site_item`) that the website reads, and `.github/workflows/recheck.yml` re-checks visitor-reported listings every 6 hours.
4. **Serve.** `web/` is a Next.js app on Cloudflare Workers via OpenNext, reading Neon over HTTP. Pushes to `main` that touch `web/` deploy automatically.

## Stack

| Part | Choice |
| --- | --- |
| Website | Next.js (App Router), React, TypeScript |
| Hosting | Cloudflare Workers through OpenNext |
| Database | Neon Postgres |
| Crawlers and matcher | Python (requests, rapidfuzz, psycopg) |
| Automation | GitHub Actions (crawl, match, deploy, checks) |

## Repository layout

| Path | What is there |
| --- | --- |
| `web/` | The website. See [web/README.md](web/README.md). |
| `scrapers/` | Shop crawlers, normalizer, matcher |
| `db/` | SQL migrations and the view refresh |
| `web/public/brand/` | Logo and icons |
| `tests/` | Python tests for normalizing and shop parsers |
| `docs/PLAN.md` | Product plan, decisions, shop survey and roadmap |
| `.github/workflows/` | Crawl, match, deploy and CI workflows |

## Run it locally

**Website** (needs Node 22 and a local Postgres; the script loads synthetic data):

```bash
cd web
npm install
./scripts/local-db.sh
echo 'LOCAL_PG_URL=postgres://dk:dk@localhost:5432/dk' > .env.local
npm run dev
npm test
```

**Crawlers and tests** (Python 3.12):

```bash
pip install requests rapidfuzz "psycopg[binary]" pytest
python -m pytest -q tests
# a real crawl writes to the database in DATABASE_URL (a Postgres connection string)
PYTHONPATH=scrapers DATABASE_URL=... python scrapers/crawl.py pixie --limit 50
```

Crawl shops from your own machine or GitHub Actions; some shop sites block cloud sandboxes.

## Secrets (GitHub Actions)

`DATABASE_URL` for the crawlers and the site, plus `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for deploys.

## Status

Live and crawling nightly. The roadmap (alerts, basket compare, more categories) is in [docs/PLAN.md](docs/PLAN.md).
