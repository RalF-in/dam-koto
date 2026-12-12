# Dam Koto: Plan from Spike to Public Launch

Published copy: https://claude.ai/artifact/LdhTzZhq7trJDpE6pVZwxq (as of 2026-12-08)

## Summary and first decisions

The plan is to build a narrow comparison site for three or four shops in about 8 weeks, and to prove people use it before automating anything at scale. One developer, near-zero running cost, no Facebook scraping in the MVP.

**What I checked so far.** These were the first partial checks, before the spike ran from GitHub Actions; see the spike results below:

- Kay Kraft (sarees, clothing) runs WordPress with what looks like WooCommerce. Listings show prices in taka. A sale section exists.
- Shajgoj (cosmetics) has a separate shop site at shop.shajgoj.com with a Next.js storefront (found by the spike, not WooCommerce). The main site's robots.txt blocks nothing. The shop's own robots.txt is not checked yet.
- Aarong: product pages did not load, so its platform and rules are unknown.

The spike below finishes this check from a network that can reach the shops.

**Two decisions needed first**

1. **Which category leads?** Recommended: cosmetics. The same lipstick or serum sells at several shops, so "cheapest for this exact product" works. Sarees are mostly unique designs, so they only support "similar items", which is a weaker first product. Sarees can follow in phase 2.
2. **Approve the data posture?** Public pages only, obey robots.txt, a low request rate, show the shop's name and link every price back to the shop's page, and never sell or copy their content. A Bangladeshi lawyer should review before public launch.

## Decisions made (2026-12-10)

1. **Cosmetics first**, but the product is category-generic from day one: a `categories` tree, category-specific attributes stored as JSON, and category pages with search and compare. Adding sarees, clothing or electronics later is new scrapers and a new category subtree, not a rewrite.
2. **Data method is my call.** The posture in this plan (public pages, robots.txt, low rate, link out, lawyer review before launch) stays.

## Spike results (2026-12-10, run from GitHub Actions)

The probe scripts (since removed; see git history) ran from GitHub Actions, where the shops are reachable. It corrected my first guesses: Shajgoj's shop is not WooCommerce.

| Shop | Category | Result | Best collection method |
| --- | --- | --- | --- |
| Shajgoj (shop.shajgoj.com) | Cosmetics | Reachable, robots.txt allows crawling. Next.js site. About 28 sitemap files, the first product sitemap alone lists 1,000 products. Product pages carry JSON-LD Product (name, brand, SKU, offers) and embedded page data with `price` and `sale_price`, for example The Ordinary Niacinamide 10%+Zinc1%: price 1650, sale price 1099. | Product sitemap, then JSON-LD plus embedded page data |
| Beautybooth BD | Cosmetics | Reachable, robots.txt allows all agents. Behind Cloudflare. Product sitemap lists 8,476 products. Product pages carry JSON-LD Product with brand, SKU, price in BDT and stock. Stocks brands such as Some By Mi and 3W Clinic. | Product sitemap, then JSON-LD |
| Kay Kraft | Sarees, clothing | WooCommerce Store API works and returned 50 products with price, regular price, sale price and stock. Prices come in minor units, so 234500 means ৳2,345. | WooCommerce Store API (later category) |
| Aarong | Sarees, clothing | Reachable but a JavaScript app; robots.txt and sitemap did not return usable data. | Needs a closer look; later category |
| Skin Cafe | Cosmetics | The domain I guessed did not resolve. Not a real candidate until I find its correct address. | Unknown |

**Verdict: go for cosmetics on technical feasibility.** Two cosmetics shops expose clean structured data, so no headless browser and no fragile HTML selectors are needed. Not yet proven: how many products overlap between Shajgoj and Beautybooth. The first task of M1 is a larger crawl to measure that overlap, because the comparison product only works if the same items appear in both.

Things the spike changed in the plan:

- **Crawl cost.** At one request per 2 seconds, Beautybooth's 8,476 pages take about 4.7 hours. A full daily crawl does not fit the free 2,000 GitHub Actions minutes a month on a private repo. Options: crawl only changed pages using sitemap `lastmod`, refresh prices from category listing pages, or make the repo public. Decide in M1.
- **Cloudflare.** Beautybooth sits behind Cloudflare, so we keep volume low and stop if blocked, rather than evade it.
- **Price fields.** Normalize all prices to integer taka before storing, since sources differ in format.

## What we collect and what we show (decided 2026-12-10)

Al wants the site to carry as much public information as possible. The approach: **collect everything the shops publish, show every fact, and link out for the rest.**

- **Store the raw record.** Every scrape keeps the full original JSON-LD and page data in a `raw` column next to the parsed fields. New fields can then be shown later without re-crawling.
- **Show facts in full.** Facts are not copyrightable the way writing and photos are, so these are listed on the product page: name, brand, category path, size or volume, shade or variant, regular price, sale price, discount percent, stock status, SKU, shop name, product URL, delivery and offer notes where public, ratings and review counts, and price history over time.
- **Show prose and photos carefully.** Product descriptions, ingredient write-ups and photos are the shops' own creative work. We show a short excerpt of the description with a "read more at the shop" link, and a single small thumbnail linked to the shop's image, not a copied image set. Ingredient lists are facts and can be shown in full when a shop publishes them.
- **Reviews:** show only the rating and count, with a link. Review text belongs to its authors.
- **Add our own data.** Cheapest shop, price per ml or gram, price change since last week, and "lowest price seen". These are what shoppers cannot get on any single shop's site, so they matter more than copied text.

| Field | Shajgoj | Beautybooth BD | Source |
| --- | --- | --- | --- |
| Name, brand, SKU | Yes | Yes | JSON-LD |
| Regular and sale price | Yes | Price confirmed; sale price to verify | Page data, JSON-LD |
| Currency, stock | Currency and stock to verify | Yes | JSON-LD offers |
| Category path | Yes | To verify | Page data |
| Description, images | Yes | Yes | JSON-LD (excerpt and link only) |
| Size, shade, variants | To verify | In the product title | Title parsing |
| Ratings, review counts | To verify | To verify | Page data |

The next spike run will dump every field name found on a sample of pages, so the "to verify" cells become facts.

## M1 overlap result (2026-12-10)

Measured from sitemap names only, no product pages fetched. Shajgoj lists 23,396 products and Beautybooth BD lists 8,476. For Beautybooth items, the best Shajgoj name match scored 90 or more (out of 100) for 1,805 items, 80 or more for 2,984, and 70 or more for 4,207.

**Verdict: overlap is large enough.** Plan for roughly 1,500 or more real shared products. Name similarity alone is not safe: samples show wrong matches at 80 to 90, such as lipstick shade 403 versus 404, or serum 3% versus 4%. So the matcher must compare brand, size, shade and numbers as separate fields, and a human confirms anything below about 95. Code: `scrapers/overlap.py`, schema: `db/migrations/001_init.sql`.

## M1 scraper results (2026-12-11)

Both scrapers parsed 30 of 30 random real products with no failures (code in `scrapers/`, run by the "Scrape sample" workflow).

- **Shajgoj:** title, brand, SKU, regular price, sale price (24 of 30 had a sale), stock and image on all 30. Sizes, ingredients and how-to-use text appear on many. Barcode and rating came back empty or zero, so they are not usable yet.
- **Beautybooth BD:** title, brand, price, stock and image on all 30. Its SKU is usually a real barcode (for example 8809598453180 for the Cosrx snail essence), which is the best matching key. Regular price is not in its structured data, so original price and discount need a page check.
- **Matching idea from this:** Beautybooth barcodes plus brand and size can pair with Shajgoj items. Shajgoj barcodes look empty, so name, brand and size still carry the match for now.

Open before a full crawl: Beautybooth prices look low for some items (Cosrx essence 30ml at ৳750), so confirm they are per-variant and current. Also pick where the data lives: a free Supabase or Neon Postgres, which needs your account.

## Feature roadmap (approved 2026-12-11)

Design work waits for Al's taste answers. Features are grouped by when they ship.

### Launch (M3)

| Feature | What it does | Data the crawler must capture |
| --- | --- | --- |
| Price history chart and "lowest in 30 days" badge | Shows each shop's price over time on the product page | Price snapshots from day one (already stored) |
| Fake-discount check | Flags a "sale" where the price was raised shortly before the discount. Our standout feature. | Price history, plus the shop's claimed old price and sale dates. We show the facts (the price on each date) and a neutral note, not an accusation, to stay accurate and low-risk. |
| Official-seller note | Says whether the shop is the brand's authorized seller, an importer, or unstated | Seller or authenticity text the shop publishes, labelled "as stated by the shop" |
| Total cost with delivery | Price plus delivery fee inside and outside Dhaka, free-delivery thresholds, cash on delivery availability | Per-shop delivery rules, collected from shop pages once and stored in a `shop_delivery` table; per-product free-shipping flags (Shajgoj already has one) |
| Bangla and English search, including Banglish | Finds "লিপস্টিক", "lipstick" and "lipstik" alike | Product titles, brand names, a transliteration and synonym list we build |
| "Similar for less" on every product page | Lists products from other shops with the same type, brand tier and size, ranked by price per unit. Matters because most products are sold by only one shop. | Size and unit parsed reliably (ml, g, pieces), product type from the category path and title, a brand-tier label we assign by hand to start |
| Budget box ("similar under ৳X") | A max-price filter on "similar for less": the visitor types a budget and sees only alternatives at or under it, still ranked by price per unit. Approved by Al 2026-12-11. | Reliable integer taka prices (already normalized) and in-stock flag, so over-budget and sold-out items are left out; a budget in a URL parameter so results can be shared |
| Price per ml or gram | Shown on every listing, so different sizes can be compared | `size_value` and `size_unit` on every listing, parsed from the size field or the title (for example "30ml", "23gm", "2 x 50g") and checked by tests |
| Deals feed | All current discounts across shops, sorted by real savings (after the fake-discount check), not by the shop's claimed percent | Regular price, sale price and their history; sale end dates where published |

Single-shop products are normal, not a gap. Each gets a full page labelled "Only at [shop]", with price history and similar alternatives. Adding a third and fourth cosmetics shop early raises the number of products with two or more prices, so the shop shortlist stays open after launch.

### Soon after launch

- Price-drop alerts by email, Messenger or WhatsApp. Needs simple accounts, so this is when sign-in gets added.
- Wishlist.
- Weekly deals digest, formatted for sharing in Facebook groups.
- Sale pages for Eid and Pohela Boishakh.
- **Basket compare.** Pick several products and see the cheapest single shop, or the best split across shops, for the whole cart with delivery included. With 2 to 3 shops the best split can be found by trying every combination, so no complex optimizer is needed. It depends on the delivery rules table, stock status, and each shop's free-delivery threshold.
- **Ask Dam Koto.** A natural-language finder, for example "best sunscreen under ৳1000 for oily skin". Design: an LLM turns the question into filters (category, price limit, skin type, brand), our database finds and ranks real products, and the LLM writes a short explanation from those rows only. It never invents products or prices.
  - **Guardrails:** recommend only products in our catalog and show their shop prices; refuse medical claims and say "check with a dermatologist" for skin conditions; cap questions per visitor per day and cap total daily spend; log questions to improve search, with no personal data.
  - **Cost rule (decided 2026-12-11):** keep it free. Ask Dam Koto is built only if a free AI service or API can be integrated; otherwise it stays on hold. Before building I check candidates such as the free tiers of Google's Gemini API, Cloudflare Workers AI and Groq, and confirm for each that the terms allow commercial use, whether prompts may be used for training, the daily limits, and that the free tier is not likely to vanish. If none qualifies, a no-AI version still ships: ordinary search with filters such as category, price limit and brand, typed or chosen from menus. It comes after the matcher and price-per-unit are solid.

### Later

- Cheaper alternatives (dupes) for a product.
- Skin-type filter. Needs ingredient lists, which Shajgoj already gives for many products.
- Coupon codes. Needs a reliable source, and a plan for expired codes.

### Effects on earlier plans

- The schema gains `shop_delivery` (fee inside Dhaka, fee outside, free-delivery threshold, COD flag, last checked) and a seller-status field on `listings`.
- Price history is now part of the launch, so no snapshot may ever be deleted.
- Messenger and WhatsApp alerts depend on their official business APIs and terms. Check before promising them.

## Shop survey and crawl waves (2026-12-11)

Al wants every branded, fixed-price cosmetics shop eventually. Shops are added in waves: Shajgoj and Beautybooth first, then two more now, three to five for the private beta, the rest after launch. All checks ran from GitHub Actions, since the cloud sandbox gets proxy 403s from BD shop sites. Access is public pages, robots.txt respected, about one request per second.

| Rank | Shop | Catalogue | Data access | Effort | Status |
| --- | --- | --- | --- | --- | --- |
| 0 | Shajgoj | about 23,400 | Sitemap, page data and JSON-LD | Done | Crawled |
| 0 | Beautybooth BD | about 8,500 | Sitemap, JSON-LD | Done | Crawled |
| 1 | Pixie La Bella (pixielabellabangladesh.com) | about 1,320 | Shopify `/products.json`: price, compare-at price (108 of the first 250 are on sale), stock, variants. robots.txt allows all. | Easy: 6 requests for the whole catalogue | Crawler added 2026-12-11 |
| 2 | Korean Shop BD (koreanshopbd.com) | about 2,550 | One sitemap, product pages with JSON-LD Product (price, SKU, brand, category, rating, shipping fee 80). robots.txt allows all. | Easy: about 2,550 page fetches | Crawler added 2026-12-11 |
| 3 | Shwapno | many; cosmetics are a small share of grocery | Product sitemaps (about 30 files); robots.txt blocks any URL with `?`. Page format not checked yet. | Medium: needs a beauty-only filter | Beta wave |
| 4 | Arogga (pharmacy, has a beauty section) | beauty share unknown | Next.js app, about 8,500 sitemap entries, no JSON-LD on category pages. robots.txt allows crawling. | Medium: page data parsing | Beta wave |
| 5 | Daraz Mall (official stores) | very large | Sitemap of 10,000-URL files; product pages are a JavaScript app with no JSON-LD found | Hard: needs the Mall-store filter and a page-data parser; their terms need a read | Post-launch |
| 6 | Chaldal | grocery with some beauty | Reachable; robots.txt has content-signal terms that need reading before any crawl | Unknown | Post-launch, after the terms review |
| 2b | Rupchorcha (rupchorcha.com) | about 1,880 | Shopify `/products.json`, robots.txt allows crawling. K-beauty plus Unilever-style mainstream brands. | Easy: 8 requests | Crawler added 2026-12-12 |
| 7 | CosmeticsBD (cosmeticsbd.com) | 63 products | WooCommerce Store API works (prices in minor units) | Easy but too small to matter | Skip for now |
| - | Rokomari | beauty brand pages | Cloudflare challenge returns 403 to bots | Blocked; we do not evade it | Skip |
| - | Glowza BD, Rosa, Skin Cafe's own site, Othoba, Priyoshop | | Glowza returned 503; Rosa (rosa.com.bd) turned out to be bathroom ware; Skin Cafe has no site of its own (sold through Rokomari, Arogga, Othoba); Othoba and Priyoshop publish no usable sitemap | Not candidates | Skip |

**Recommendation.** Build Pixie La Bella and Korean Shop BD now (done). Pixie La Bella stocks mainstream makeup and body-care brands (Maybelline, Vaseline) that overlap with Shajgoj. Korean Shop BD stocks K-beauty that overlaps with both Shajgoj and Beautybooth, and its JSON-LD already includes the shipping fee, which feeds the total-cost feature. For the private beta add Shwapno's beauty aisle and Arogga's beauty section, which both carry everyday brands. Leave Daraz Mall and Chaldal until after launch, because their pages need heavier parsing and their terms need a read. Still to find: independent Dhaka beauty shops on Shopify or WooCommerce, which the same crawler patterns cover in about an hour each. Worth checking the shop list Al knows from Facebook.

Matcher change: with three or more shops, a listing can join a product that an earlier shop pair created, and the pair step runs for every shop pair. Keep one listing per shop per product.

## Phase 0: the technical spike (week 1)

The spike answers five questions in about a week and ends with a written go or no-go. Output: a short report plus a throwaway script that fetches 50 products from each shop.

### Shop shortlist

Test five candidates and keep the best three. One category needs at least two shops that stock overlapping products, or there is nothing to compare.

| Shop | Category | Platform | Confirmed so far | Still to confirm |
| --- | --- | --- | --- | --- |
| Shajgoj (shop.shajgoj.com) | Cosmetics | Next.js (checked in the spike) | Main site robots.txt allows all; product URLs follow /product/slug | Shop robots.txt, price and sale-price fields, stock status |
| Kay Kraft | Sarees, clothing | WordPress, likely WooCommerce | Taka prices on listings; "On Sale" menu exists | Whether sale items show original and discounted price |
| Aarong | Sarees, clothing | Unknown | Nothing; product pages did not load | Platform, robots.txt, whether pages need JavaScript |
| Second cosmetics shop | Cosmetics | To pick | Not chosen yet | Must stock brands that Shajgoj also sells |
| Third shop | Either | To pick | Not chosen yet | Pick after day 1 results |

Two shops being only half-verified is the main reason to run the spike before building. No shop is a good source until its product data has actually been fetched.

### How to collect each shop's data

Try these in order and stop at the first that works. Each step down is more fragile and more work.

1. **A built-in JSON feed.** WooCommerce shops usually expose /wp-json/wc/store/v1/products, and Shopify shops expose /products.json. Clean prices, sale prices, stock and images, with no HTML parsing.
2. **Sitemap plus structured data.** Read sitemap.xml for product URLs, then read the JSON-LD Product block on each page.
3. **HTML parsing.** CSS selectors per shop. Breaks when the theme changes, so each shop gets a test that fails loudly.
4. **Headless browser.** Only for shops that render prices with JavaScript. Slower and costlier, so avoid it unless a shop is worth it.

Facebook pages are out of the MVP. Meta's official API gives apps little access to other pages' public posts, and scraping Facebook breaks its terms. Posts are also unstructured text and photos, so prices are hard to extract reliably. If Facebook-only offers matter later, a person can enter them by hand, or a shop can send them to us.

### Update frequency

Start with one run a day early in the morning Dhaka time, and show a "last checked" time on every price. Move to twice a day around Eid, Pohela Boishakh and big sales, when discounts change fastest. Hourly scraping adds cost, ban risk and little value at this stage.

### Matching the same or similar product

Matching is the hard part of this product, so the spike should test it on real data.

- **Exact matches (cosmetics).** Normalize each title: lowercase, strip words like "original" or "buy", split out brand, product name and size (50ml, 100g) and shade. Generate candidate pairs by brand plus fuzzy name similarity. A human confirms or rejects each pair in a small admin page, and confirmed pairs are stored for good. After a few hundred confirmations, auto-accept very high scores.
- **Similar items (sarees, clothing).** Do not pair them automatically. Tag each item by type, fabric and price band, and let users browse a group such as "cotton sarees under ৳3,000".
- **Later.** Text embeddings or an LLM can propose matches too, but they are not needed until the manual queue becomes the bottleneck.

**Spike exit criteria:** at least three shops return 50 or more products each with price, sale price and URL; at least 20 products match across two shops; and a written note says whether it is a go.

## Architecture and stack

The simplest reliable setup is one database, one scheduled scraper job, and one website. Nothing else: no queues, no microservices, no separate API server.

| Part | Choice | Why | Cost at MVP |
| --- | --- | --- | --- |
| Database | Postgres on Supabase or Neon | Free tier, real SQL for price history, easy backups | ৳0 |
| Scrapers | Python scripts (requests, selectolax, rapidfuzz) | Best scraping and text-matching libraries | ৳0 |
| Scheduler | GitHub Actions cron | Free for a public repo, logs and failures visible, no server to run | ৳0 |
| Website | Next.js with server rendering, hosted on Cloudflare | Cloudflare's free plan allows commercial use; Vercel Hobby does not | ৳0 |
| Admin / match review | One password-protected page in the same app | Avoids building a second tool | ৳0 |
| Domain | A .com, later .com.bd if wanted | Needed for a shareable URL | about $10 a year |
| Analytics | Plausible self-hosted, or Cloudflare Web Analytics | Enough to see visits and outbound clicks | ৳0 |

Repo layout: `scrapers/` (one module per shop plus a shared runner), `web/` (the site), `db/` (migrations) and `docs/`.

**Data model, five tables.** `shops`, `listings` (one row per shop product: title, URL, image, category), `price_snapshots` (listing, price, sale price, in stock, time), `products` (our canonical product) and `matches` (listing to product, who confirmed it). Keeping every snapshot from day one gives price history for free later.

**Flow.** The daily job scrapes each shop, writes new snapshots, flags listings that vanished, and proposes new match candidates. The site reads the database and shows, for a product, every shop's price, discount and last-checked time, with a button that goes to the shop.

**Choices to defend.** Python for scrapers and TypeScript for the site is two languages, but each is the best tool for its job and the only seam is the database. Free tiers have limits: Supabase pauses idle projects after a week of inactivity, which a daily job prevents, and GitHub's free minutes are only unlimited for public repos. Verify current limits and terms before launch.

**Deliberately not in the MVP:** user accounts, a mobile app, an API, search engines like Elasticsearch, a message queue, a proxy network, and Facebook scraping.

## Milestones, risks and what comes after

There is no fixed deadline, so these are sequence and exit criteria, with rough durations. Do not start a milestone until the previous one's exit criteria are met.

### Milestones

| # | Milestone | Rough time | Exit criteria |
| --- | --- | --- | --- |
| M0 | Technical spike | Week 1 | 3 shops return 50+ products each; 20+ cross-shop matches; written go or no-go |
| M1 | Data pipeline | Weeks 2 to 3 | Daily job scrapes 3 shops into Postgres with price history; a broken scraper raises an alert |
| M2 | Matching and review page | Weeks 3 to 4 | 100+ confirmed matches; matching rules cover brand, size and shade |
| M3 | Web MVP | Weeks 4 to 6 | Search, category pages, product page with all shop prices, discount, last-checked time, link out; works well on a phone |
| M4 | Private beta | Weeks 6 to 8 | 30 to 50 real shoppers from Facebook groups and friends; feedback and outbound clicks recorded |
| M5 | Public launch | Weeks 8 to 10 | Domain, privacy and terms pages, a takedown contact for shops, lawyer review done, analytics on |

Each milestone ends with a commit and a tagged release. Success for the MVP, in order: shoppers return in week two, they click through to shops, and at least one shop asks to be listed or featured.

### Risks

| Risk | Why it matters | What we do |
| --- | --- | --- |
| Scraping legality | Shops' terms may forbid it, and copyright and data-protection rules apply. This is not legal advice. | Public pages only, obey robots.txt, low rate, a clear identifying user agent, link out, no copying of descriptions or full image sets, a takedown contact, and a local lawyer's review before M5 |
| Facebook access | No reliable official way to read other pages' posts; scraping breaks its terms | Leave it out of the MVP; manual entry or shop-provided feeds later |
| Data freshness | A wrong price destroys trust fast | Daily runs, "last checked" on every price, hide listings not seen for 3 days, one-click report-a-wrong-price |
| Scrapers breaking | Themes change without warning | A test per shop, alert on zero results or a sudden price drop, keep to JSON feeds where possible |
| Bad matches | A wrong match is worse than none | Human review first; show only confirmed matches; confidence threshold later |
| Being blocked | Shops may rate-limit or use bot protection | Low volume, no evasion tricks; if blocked, ask the shop for a feed rather than fight it |
| Solo-developer overload | Scraper upkeep grows with every shop | Cap at 3 to 5 shops until users prove the value; prefer shops with JSON feeds |
| Free-tier limits and terms | Free plans change | Check terms before M5; the stack is plain Postgres and standard code, so moving is cheap |

### After the MVP

Only after the beta shows real use:

- Add shops and the second category (sarees and clothing as "similar items").
- Price history charts and "price dropped" alerts by email or Telegram.
- A PWA so the site can be added to the phone's home screen.
- Bangla search and Bangla product names.
- Monetization: affiliate or pay-per-click deals with shops, or featured listings. Talk to shops early, because partnerships also give official data feeds and fix most legal and freshness risks.
- Facebook-only offers, through partner feeds or manual entry.

### Next step

On the answers to the two decisions, write the spike script and run it in GitHub Actions, where the shops are reachable, then report a go or no-go with real numbers.
