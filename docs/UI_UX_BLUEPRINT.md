# Dam Koto (দাম কত) — Overall UI/UX Blueprint

Captured on **2026-12-17** from an interactive UI/UX design review as Dam Koto expanded from a cosmetics-only prototype into **32 active retailers in Bangladesh** across Beauty & Care, Electronics, Clothing & Shoes, Home & Furniture, and Groceries.

---

## 1. Strategic Direction & Core Principles

1. **Keep the boutique receipt-and-glass identity, scale the IA and flows**: Preserve the signature warm-cream paper, gold-foil glass surfaces, hanging price tags, rolling receipt digits (`Flap`), photo morphs, and bilingual EN/বাংলা switching while upgrading navigation, discovery, filtering, and product-level trust across every vertical.
2. **Zero database schema changes**: Reorganize departments cleanly at the frontend taxonomy layer over existing `ptype` codes and read directly from `site_item`, `site_listing`, `shops`, `shop_delivery`, `listings`, and `price_snapshots`.
3. **Preserve legacy URLs**: Every legacy beauty URL (`/c/skincare`, `/c/sunscreen`, `/c/makeup`, `/c/hair`, `/c/body`, `/c/fragrance`, `/c/personal`) remains directly accessible (HTTP `200`, no redirects) as a first-class aisle inside Beauty & Care.
4. **Bangladesh-wide framing**: Distinguish between **Bangladesh-wide** price comparison (copy, titles, metadata) and **Inside Dhaka / Outside Dhaka** delivery tiers. Use `"this device"` instead of `"this phone"` for browser-saved state.

---

## 2. Visual System & Typography

- **Default Theme & Accessibility**: Warm **Light cream** theme with **High contrast** enabled by default (ensuring crisp legibility and seamless `mix-blend-mode: multiply` blending of white-background shop photos), plus full dark-mode support, `Text size` stepper (`87.5%`–`150%`), and `Pause background motion`.
- **Typography Split**:
  - **Display & Receipt Branding** (`Cormorant Garamond` / `Tiro Bangla`): Page hero `<h1>`, section `<h2>`, product page `<h1>`, shop names, receipt totals, and directory titles.
  - **Product Titles & Dense Metadata** (`Manrope` / `Noto Sans Bengali`): Listing rows, autocomplete items, deck cards, and comparison column titles use crisp sans-serif with 2-line clamping and date cleanup (`cleanTitle`) so spec-heavy electronics, watches, clothing, and grocery names scan effortlessly.
  - **Prices & Figures** (`DM Mono`): Tabular lining figures (`tabular-nums lining-nums`) for taka amounts, delivery math, and unit prices.
- **Curated Backgrounds (4 Options)**:
  - Default: **Banknote lines** (`guilloche`) — calm, subject-native linework.
  - Alternatives in Appearance menu: **Taka coins** (`coins`), **Receipt paper** (`paper`), **Plain paper** (`plain`).

---

## 3. Information Architecture & Navigation Chrome

### 6 Balanced Top-Level Navigation Destinations
1. **Deals** (`/deals`)
2. **Beauty & care** (`/c/beauty` — unifies `Skincare`, `Sunscreen`, `Makeup`, `Hair`, `Body`, `Fragrance`, `Personal care`)
3. **Electronics** (`/c/electronics`)
4. **Clothing & shoes** (`/c/clothing`)
5. **Home & furniture** (`/c/home`)
6. **Groceries** (`/c/grocery`)

*(Plus `All shops` at `/shops` and `How it works` at `/about` in desktop nav/menu/footer; `Books` remains defined in `GROUPS` and hidden from active navigation until a shop is added.)*

### Two-Tier Sub-Navigation Inside `/c/[slug]`
- **Beauty & care** (`/c/beauty` & legacy aisles): Compact horizontal aisle strip (`All Beauty & care`, `Skincare`, `Sunscreen`, `Makeup`, `Hair`, `Body`, `Fragrance`, `Personal care`) with counts, plus subtype pills when inside an aisle; full subtype tree inside the filter sidebar / mobile drawer.
- **Other Departments** (`Electronics`, `Clothing & shoes`, `Home & furniture`, `Groceries`): Compact horizontal strip of `"All [Dept]"` + top ~8 subtypes sorted by count; full subtype list inside the filter sidebar / mobile drawer.

### Header & Search Access
- **Desktop (`>=1024px`)**:
  - Header stays **pinned** on scroll (no hide-on-scroll) so navigation, live-autocomplete header search (`.barsearch`), and the sticky filter sidebar remain aligned.
  - Duplicate category chip strip (`CatChips`) is hidden on desktop category pages (`.desknav` already covers departments).
- **Mobile (`<1024px`)**:
  - Floating glass top bar keeps hide-on-scroll down / reveal-on-scroll up.
  - Non-home, non-search pages gain a **Search icon button** opening a native modal search overlay (`<dialog>`) with auto-focus, live `/api/suggest` results, and multi-category tries.
- **Always-Visible Saved Bookmark**: `SavedLink` stays visible in the header at all times with a live count badge when ≥1 item is saved.
- **Streamlined Menu (`#menu`)**: Grouped cleanly into **Browse** (`Deals`, `Saved`, `All shops`, `How it works`, 5 departments), **Appearance** (2×2 background swatches), and **Accessibility** (`Text size`, `High contrast`, `Pause motion`).

---

## 4. Page-by-Page UX Upgrades

### Home (`/`)
1. **Hero + Search**: Multi-category EN/বাং/Banglish typo hints (`TRIES` across beauty, tech, clothing, groceries). Typing opens live `/api/suggest` dropdown; submitting navigates cleanly to `/search?q=...` without shifting the Home layout mid-type.
2. **Department Showcase (`DeptStrip`)**: Compact 6-tile grid (`Deals` + 5 departments) with live item counts.
3. **Category-Balanced `Dropped today` Deck**: Round-robin selection across departments so drops represent the breadth of dam-koto's 32 shops.
4. **Multi-Shop Highlights**: Clean 2-column/3-column `ResultList` of products sold at multiple shops + `"Show all N"`.
5. **Trust Strip (`TrustStrip`)**: Concise 3-pillar summary (`32 active shops`, `Delivery & COD math`, `Fake-discount check`) linking to `/shops` and `/about`.

### Browse, Search & Deals (`/c/[slug]`, `/search`, `/deals`)
- **Enriched Receipt Rows (`ResultList`)**:
  - Cleaned 2-line titles, brand, size, `"N shops"` badge or `"Only at Shop"`, out-of-stock indicator.
  - Secondary micro-line showing price per unit (`৳/100 ml`, `৳/piece`, etc.) and `"30d low"` badge when applicable.
  - Crossed-out `was` price + compact `-X%` savings pill when on sale.
  - Subtle **quick-Save** button (`QuickSave`) rendered as a sibling to the row link, triggering non-blocking toast feedback (`"Saved · View list"`).
- **Responsive Filtering & Sorting (`FilterPanel`, `FilterDrawer`)**:
  - **Desktop**: `260px` sticky left filter sidebar with searchable Shop & Brand lists, subtype facets, price min/max, stock/sale/where-sold controls, and Sort selector.
  - **Mobile**: Horizontal 1-tap quick-filter pills (`Filters · N` drawer trigger, `In stock`, `On sale` / `Real only`, `2+ shops`) + Sort selector, opening a native modal `<dialog>` filter drawer.
  - **Deals (`/deals`)**: Gains full filtering & sorting (department, shop, brand, price range, `"Hide inflated deals"`, sort by real saving / % off / price).

### Product Page (`/p/[key]`)
- **Breadcrumbs**: `Home › Department › (Aisle ›) Type`.
- **Action Row**: `SaveButton` + 1-tap `ShareButton` (Web Share API with clipboard copy + toast feedback).
- **Out-of-Stock Callout**: Prominent garnet banner when all tracked shops are out of stock, with jump CTA to `"Similar for less"`.
- **Receipt & Delivery Comparison (`Compare`)**:
  - Primary `"Go to [Shop] ↗"` CTA inside the receipt slip.
  - Single-shop framing: `"Only at [Shop]"` receipt lead + quick jump to `"Similar for less"`.
  - Compact Delivery (`No` / `Inside Dhaka` / `Outside Dhaka`) + Payment (`COD` / `Online`) + Quantity bar, **persisting Delivery & Payment choices across pages** via `localStorage` (`dk-delivery-pref`).
  - Labeled `"Visit ↗"` shop-tag CTAs and inline `"Inflated discount"` badges directly on flagged shop tags, backed by a prominent garnet callout card below the race.

### Saved (`/saved`) & Side-by-Side Compare (`/compare`)
- **`/saved` (`SavedList`)**: Re-fetches live prices and stock status via `/api/items?k=...` on mount and surfaces price changes alongside clean `"this device"` copy.
- **`/compare` (`CompareBoard`)**: Adds the persisted **Delivery & Payment toggle** at the top (dynamically recalculating totals, cheapest winner, and savings badge), `"Share comparison"` button, and per-column remove controls.

### Transparency & Footer (`/shops`, `/about`, `Footer`)
- **`Footer`**: Compact structured footer mounted globally with Browse links (`Deals`, 5 departments) and Dam Koto links (`All shops`, `How it works`, `Saved list`).
- **`/shops`**: Directory of all active tracked shops with department tags, product counts, last checked date, verified/estimated Inside & Outside Dhaka delivery fees, free-delivery thresholds, COD status, shipping source links, and browse links (`/c/all?shop=<slug>`).
- **`/about`**: Bilingual explanation of Dam Koto's comparison model, nightly crawls + 6h re-check bot, fake-discount checks, delivery verification, and shop takedown/contact channel.

---

## 5. Implementation Phases

- **Phase 1 — IA, Chrome & Visual System**: 5-department + Deals taxonomy (with legacy URL support), multi-category search synonyms, `cleanTitle`, i18n/prefs/Toast, typography split, 4 curated backgrounds, pinned desktop header + mobile search dialog + autocomplete desktop search, always-visible `SavedLink`, `Footer`, `/shops`, `/about`, `/api/items`.
- **Phase 2 — Home, Browse & Filtering**: Home `DeptStrip` + category-balanced `Deck` + `TrustStrip`, Home search dropdown -> `/search`, enriched `ResultList` + `QuickSave`, sticky desktop filter sidebar + mobile quick-filter pills & drawer, two-tier sub-categories, `/deals` filters & sort.
- **Phase 3 — Product Page, Saved & Compare**: Breadcrumbs, `ShareButton`, Out-of-Stock banner, receipt CTA, labeled shop tags, inline fake-discount badges & callout, persisted delivery preferences, single-shop framing, live-refreshed `/saved`, and delivery-aware `/compare`.
