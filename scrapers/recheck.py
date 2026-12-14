"""Re-check listings that visitors reported as wrong (table reports, db/migrations/014_reports.sql).

For each open report: fetch the shop's page again with that shop's own parser, save the fresh price
(db.save), then close the report with an outcome:
  changed  the shop's price or stock now differs from what the site showed (the site is fixed on refresh)
  same     the shop still shows what we showed (a "product"/"other" report then needs a human look)
  gone     the shop no longer lists it (404 or missing from its feed)
  error    the page could not be fetched or parsed; retried on the next run, closed after 3 tries
Shops whose crawler reads a whole feed (Shopify, WooCommerce, Arogga ...) reload that feed once per run.
Rebuilds the site views when anything changed. Deletes closed reports older than 30 days.
Usage: python scrapers/recheck.py [--budget-minutes 40] [--limit 300]"""
import argparse, importlib, time
import requests
import common, db

ap = argparse.ArgumentParser()
ap.add_argument("--budget-minutes", type=float, default=40)
ap.add_argument("--limit", type=int, default=300, help="most listings re-checked in one run")
ap.add_argument("--delay", type=float, default=1.0)
a = ap.parse_args()
common.DELAY = a.delay

conn = db.connect()
db.migrate(conn)
conn.execute("delete from reports where checked_at < now() - interval '30 days'")

# one row per reported listing (several reasons can be open for the same listing); most-reported first
rows = conn.execute(
    """select r.listing_id, l.url, s.slug, array_agg(r.id), array_agg(r.reason), max(r.seen_price), bool_and(r.seen_stock),
              sum(r.n), max(coalesce((r.outcome = 'error')::int, 0))
       from reports r join listings l on l.id = r.listing_id join shops s on s.id = l.shop_id
       where r.checked_at is null
       group by 1, 2, 3 order by sum(r.n) desc, min(r.created_at) limit %s""", (a.limit,)).fetchall()
print(f"{len(rows)} reported listings to re-check", flush=True)

latest_sql = """select dk_price(regular_price, sale_price), in_stock from price_snapshots
                where listing_id = %s order by taken_at desc, id desc limit 1"""
mods, feeds_loaded, sids = {}, set(), {}
start, changed_any, counts = time.time(), False, {}
review = []


def fetch_rec(slug, url):
    """The shop's current record for this URL, or None if the shop no longer lists it."""
    mod = mods.setdefault(slug, importlib.import_module(slug))
    load = getattr(mod, "load", common.fetch)
    try:
        page = load(url)
    except KeyError:
        # a feed-based crawler: its load() reads a cache filled by product_urls()
        if slug in feeds_loaded:
            return None
        feeds_loaded.add(slug)
        print(f"{slug}: loading the shop feed", flush=True)
        mod.product_urls()
        try:
            page = load(url)
        except KeyError:
            return None
    return mod.parse(url, page)


for listing_id, url, slug, ids, reasons, seen_price, seen_stock, n, errored_before in rows:
    if time.time() - start > a.budget_minutes * 60:
        print("time budget reached", flush=True)
        break
    try:
        rec = fetch_rec(slug, url)
        if rec is None:
            outcome = "gone"
        else:
            sid = sids.setdefault(slug, db.shop_id(conn, slug))
            db.save(conn, sid, rec)
            price, stock = conn.execute(latest_sql, (listing_id,)).fetchone()
            outcome = "changed" if (seen_price is not None and price != seen_price) or (seen_stock is not None and stock != seen_stock) else "same"
    except requests.HTTPError as e:
        outcome = "gone" if e.response is not None and e.response.status_code in (404, 410) else "error"
    except Exception as e:  # a parser that no longer fits the page, a timeout ...
        print("ERROR", slug, url, str(e)[:120], flush=True)
        outcome = "error"
    counts[outcome] = counts.get(outcome, 0) + 1
    changed_any |= outcome in ("changed", "gone")
    if outcome == "error" and not errored_before:
        # keep it open for one more try on the next run
        conn.execute("update reports set outcome = 'error' where id = any(%s)", (ids,))
        continue
    conn.execute("update reports set checked_at = now(), outcome = %s where id = any(%s)", (outcome, ids))
    if outcome == "same" and set(reasons) & {"product", "other"}:
        review.append(f"  {slug} {url} ({', '.join(sorted(set(reasons)))}, {n} report(s))")
    print(f"{outcome:8} {slug} {url} reasons={','.join(sorted(set(reasons)))} n={n}", flush=True)

if changed_any:
    db.refresh_site(conn)
print("SUMMARY " + " ".join(f"{k}={v}" for k, v in sorted(counts.items())) if counts else "SUMMARY nothing to check")
if review:
    print("Shop page matches our data, but visitors flagged the product or info. Look at these by hand:")
    print("\n".join(review))
