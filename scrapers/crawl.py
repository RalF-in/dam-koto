"""Crawl one shop into Postgres. Skips listings seen recently, stops at the time budget.
Usage: python scrapers/crawl.py <shajgoj|beautybooth> [--limit N] [--budget-minutes M]"""
import argparse, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import common
import db, shajgoj, beautybooth, pixie, koreanshop, rupchorcha, arogga, shwapno, yellow, bata, kaykraft, lereve, dorjibari, lottobd, diamu, smartbd, otobi, bigbasket, techland, applegadgets, ultratech, binarylogic, startech, koreanmartbd, dazzle, akhtar, casio, watchshop, hatil, transcom, ministerbd, ryans, gulbhahar, nymistore, organiconline, organicfarmingbd

MODS = {"shajgoj": shajgoj, "beautybooth": beautybooth, "pixie": pixie, "koreanshop": koreanshop, "rupchorcha": rupchorcha, "arogga": arogga, "shwapno": shwapno,
        "yellow": yellow, "bata": bata, "kaykraft": kaykraft, "lereve": lereve, "dorjibari": dorjibari, "lottobd": lottobd, "diamu": diamu, "smartbd": smartbd, "otobi": otobi, "bigbasket": bigbasket, "techland": techland, "applegadgets": applegadgets, "ultratech": ultratech, "binarylogic": binarylogic, "startech": startech, "koreanmartbd": koreanmartbd, "dazzle": dazzle, "akhtar": akhtar, "casio": casio, "watchshop": watchshop, "hatil": hatil, "transcom": transcom, "ministerbd": ministerbd, "ryans": ryans, "gulbhahar": gulbhahar, "nymistore": nymistore, "organiconline": organiconline, "organicfarmingbd": organicfarmingbd}

ap = argparse.ArgumentParser()
ap.add_argument("shop", choices=MODS)
ap.add_argument("--limit", type=int, default=0)
ap.add_argument("--budget-minutes", type=float, default=300)
ap.add_argument("--delay", type=float, default=1.0)
ap.add_argument("--workers", type=int, default=1, help="pages fetched at the same time (each worker waits --delay before every request)")
ap.add_argument("--fresh-hours", type=float, default=20, help="skip pages fetched this recently (0 = refetch all)")
a = ap.parse_args()
common.DELAY = a.delay

mod = MODS[a.shop]
conn = db.connect()
db.migrate(conn)
sid = db.shop_id(conn, a.shop)
urls = mod.product_urls()
done = db.fresh_urls(conn, sid, a.fresh_hours) if a.fresh_hours > 0 else set()
todo = [u for u in urls if u not in done]
if a.limit:
    todo = todo[: a.limit]
print(f"{a.shop}: {len(urls)} in sitemap, {len(done)} fresh, {len(todo)} to fetch", flush=True)

start, ok, bad, stop = time.time(), 0, 0, False
getpage = getattr(mod, "load", common.fetch)


def work(u):
    """Fetch and parse one page (runs in a worker thread; every worker still waits common.DELAY before each request)."""
    try:
        return u, mod.parse(u, getpage(u)), None
    except Exception as e:
        return u, None, e


def check_size():
    # The free Neon plan holds 512 MB. Stop adding new listings well before that (DB_LIMIT_MB, default 400).
    size_mb = conn.execute("select pg_database_size(current_database())/1048576.0").fetchone()[0]
    if size_mb > float(os.environ.get("DB_LIMIT_MB", "400")):
        print(f"database is {size_mb:.0f} MB, over the limit: stopping", flush=True)
        return True
    return False


BATCH = max(a.workers * 8, 8)
with ThreadPoolExecutor(max_workers=a.workers) as pool:
    for lo in range(0, len(todo), BATCH):
        if time.time() - start > a.budget_minutes * 60:
            print("time budget reached", flush=True)
            break
        for u, rec, err in pool.map(work, todo[lo:lo + BATCH]):
            if err is None:
                try:
                    db.save(conn, sid, rec)
                    ok += 1
                    continue
                except Exception as e:
                    err = e
            bad += 1
            print("FAIL", u, str(err)[:100], flush=True)
        done_n = min(lo + BATCH, len(todo))
        if done_n // 200 > lo // 200:
            print(f"progress {done_n}/{len(todo)} ok={ok} fail={bad}", flush=True)
            if check_size():
                break
print(f"SUMMARY shop={a.shop} ok={ok} fail={bad} remaining={len(todo) - ok - bad}")
n = conn.execute("select count(*) from listings where shop_id=%s", (sid,)).fetchone()[0]
print(f"listings in db for {a.shop}: {n}")
# Red only for a real outage: nothing could be fetched AND most of the shop is not already fresh.
# (A few permanently dead pages, e.g. out-of-stock items without a price, must not turn the nightly run red.)
sys.exit(0 if ok or not todo or len(done) * 2 >= len(urls) else 1)
