"""Crawl one shop into Postgres. Skips listings seen recently, stops at the time budget.
Usage: python scrapers/crawl.py <shop> [--limit N] [--budget-minutes M] [--workers W]

The time budget counts from the start of the job, including reading the sitemap or the shop's feed
(Le Reve's feed alone takes over an hour), so the job ends cleanly before the 340-minute Actions limit.
Exit code: red only for a real outage (pages could not be fetched at all), never because some sitemap URLs
are not product pages (category, offer or info pages fail to parse; that is expected)."""
import argparse, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import requests
import common
import db, shajgoj, beautybooth, pixie, koreanshop, rupchorcha, arogga, shwapno, yellow, bata, kaykraft, lereve, dorjibari, lottobd, diamu, smartbd, otobi, bigbasket, techland, applegadgets, ultratech, binarylogic, startech, koreanmartbd, dazzle, akhtar, casio, watchshop, hatil, transcom, ministerbd, ryans, gulbhahar, nymistore, organiconline, organicfarmingbd, gadgetandgear, sundora, ohsogo, ucc, rangsemart, khaasfood, navanafurniture, fabrilife, sailor, computervillage

MODS = {"shajgoj": shajgoj, "beautybooth": beautybooth, "pixie": pixie, "koreanshop": koreanshop, "rupchorcha": rupchorcha, "arogga": arogga, "shwapno": shwapno,
        "yellow": yellow, "bata": bata, "kaykraft": kaykraft, "lereve": lereve, "dorjibari": dorjibari, "lottobd": lottobd, "diamu": diamu, "smartbd": smartbd, "otobi": otobi, "bigbasket": bigbasket, "techland": techland, "applegadgets": applegadgets, "ultratech": ultratech, "binarylogic": binarylogic, "startech": startech, "koreanmartbd": koreanmartbd, "dazzle": dazzle, "akhtar": akhtar, "casio": casio, "watchshop": watchshop, "hatil": hatil, "transcom": transcom, "ministerbd": ministerbd, "ryans": ryans, "gulbhahar": gulbhahar, "nymistore": nymistore, "organiconline": organiconline, "organicfarmingbd": organicfarmingbd,
        "gadgetandgear": gadgetandgear, "sundora": sundora, "ohsogo": ohsogo, "ucc": ucc, "rangsemart": rangsemart, "khaasfood": khaasfood,
        "navanafurniture": navanafurniture, "fabrilife": fabrilife, "sailor": sailor, "computervillage": computervillage}

# Errors that mean "could not get the page" (blocked, down, unreachable), as opposed to "the page is not a product".
FETCH_ERRORS = (requests.HTTPError, requests.ConnectionError, requests.Timeout)


def is_fetch_error(e):
    if isinstance(e, requests.HTTPError) and e.response is not None and e.response.status_code in (404, 410):
        return False        # a dead product page, not an outage
    return isinstance(e, FETCH_ERRORS)


def is_outage(todo_count, ok, db_bad, fresh_count, db_count):
    mostly_fresh = db_count > 0 and fresh_count * 2 >= db_count
    return bool(todo_count) and ok == 0 and (db_bad > 0 or not mostly_fresh)


if __name__ == "__main__":
    start = time.time()     # the budget includes reading the sitemap / feed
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
    done, stale = db.shop_urls(conn, sid, a.fresh_hours)
    todo = [u for u in urls if u not in done]
    if stale:
        known = sorted((u for u in todo if u in stale), key=stale.__getitem__)
        todo = known + [u for u in todo if u not in stale]
    if a.limit:
        todo = todo[: a.limit]
    print(f"{a.shop}: {len(urls)} in sitemap, {len(done)} fresh, {len(todo)} to fetch "
          f"(listing took {(time.time() - start) / 60:.1f} min)", flush=True)

    ok, bad, fetch_bad, db_bad, handled = 0, 0, 0, 0, 0
    getpage = getattr(mod, "load", common.fetch)

    def work(u):
        """Fetch and parse one page (runs in a worker thread; every worker still waits common.DELAY before each request)."""
        try:
            return u, mod.parse(u, getpage(u)), None
        except Exception as e:
            return u, None, e

    def reconnect():
        global conn
        try:
            conn.close()
        except Exception:
            pass
        print("db connection dropped, reconnecting...", flush=True)
        conn = db.connect()
        return conn

    def check_size():
        # The free Neon plan holds 512 MB. Stop adding new listings well before that (DB_LIMIT_MB, default 400).
        global conn
        for attempt in range(2):
            try:
                conn = db.ensure(conn)
                size_mb = conn.execute("select pg_database_size(current_database())/1048576.0").fetchone()[0]
                if size_mb > float(os.environ.get("DB_LIMIT_MB", "400")):
                    print(f"database is {size_mb:.0f} MB, over the limit: stopping", flush=True)
                    return True
                return False
            except db.psycopg.OperationalError:
                if attempt == 0:
                    reconnect()
                    continue
                raise

    BATCH = max(a.workers * 8, 50)
    with ThreadPoolExecutor(max_workers=a.workers) as pool:
        for lo in range(0, len(todo), BATCH):
            if time.time() - start > a.budget_minutes * 60:
                print("time budget reached", flush=True)
                break
            recs = []
            for u, rec, err in pool.map(work, todo[lo:lo + BATCH]):
                if err is None:
                    recs.append(rec)
                    continue
                bad += 1
                fetch_bad += is_fetch_error(err)
                print("FAIL", u, str(err)[:100], flush=True)
            conn = db.ensure(conn)
            try:
                saved = db.save_many(conn, sid, recs)
            except db.psycopg.OperationalError:
                reconnect()
                saved = db.save_many(conn, sid, recs)
            for rec, err in saved:
                if err is None:
                    ok += 1
                else:
                    bad += 1
                    db_bad += 1
                    print("FAIL", rec["url"], str(err)[:100], flush=True)
            handled = min(lo + BATCH, len(todo))
            if handled // 1000 > lo // 1000:
                print(f"progress {handled}/{len(todo)} ok={ok} fail={bad} ({(time.time() - start) / 60:.0f} min)", flush=True)
                if check_size():
                    break
    print(f"SUMMARY shop={a.shop} ok={ok} fail={bad} (could not fetch: {fetch_bad}, db errors: {db_bad}) remaining={len(todo) - handled}")
    try:
        conn = db.ensure(conn)
        n = conn.execute("select count(*) from listings where shop_id=%s", (sid,)).fetchone()[0]
    except db.psycopg.OperationalError:
        reconnect()
        n = conn.execute("select count(*) from listings where shop_id=%s", (sid,)).fetchone()[0]
    print(f"listings in db for {a.shop}: {n}")
    sys.exit(1 if is_outage(len(todo), ok, db_bad, len(done), n) else 0)
