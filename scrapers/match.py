"""Match the same product across shops. Run after a crawl.
Steps: (1) fill size, brand and clean-title columns, (2) pair listings of two shops by brand,
name similarity and guards (same numbers, same size, same pack), (3) store pairs, auto-accept the safest.
Usage: python scrapers/match.py [shopA shopB]"""
import sys
from collections import defaultdict
from rapidfuzz import fuzz, process
import db
from normalize import parse_size, pack_count, clean_title, number_tokens, norm_brand

AUTO, REVIEW = 93, 80


def fill_normalized(conn):
    rows = conn.execute("select id,title,brand,attributes from listings where title_clean is null").fetchall()
    for batch_start in range(0, len(rows), 500):
        params = []
        for id_, title, brand, attrs in rows[batch_start:batch_start + 500]:
            val, unit = parse_size(title)
            if val is None and isinstance(attrs, dict) and attrs.get("size"):
                val, unit = parse_size(str(attrs["size"]))
            params.append((val, unit, pack_count(title), norm_brand(brand), clean_title(title, brand), id_))
        with conn.cursor() as cur:
            cur.executemany("update listings set size_value=%s,size_unit=%s,pack_count=%s,brand_norm=%s,title_clean=%s where id=%s", params)
    print(f"normalized {len(rows)} listings")


def same_size(a, b):
    if a["size_value"] is None or b["size_value"] is None:
        return True            # unknown size: let a human decide
    if a["size_unit"] != b["size_unit"]:
        return False
    x, y = float(a["size_value"]), float(b["size_value"])
    return abs(x - y) <= 0.01 * max(x, y)


def load(conn, slug):
    cur = conn.execute("""select l.id,l.title,l.brand_norm,l.title_clean,l.size_value,l.size_unit,l.pack_count
                          from listings l join shops s on s.id=l.shop_id where s.slug=%s and l.title_clean is not null""", (slug,))
    cols = [c.name for c in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def pair(conn, slug_a, slug_b):
    A, B = load(conn, slug_a), load(conn, slug_b)
    by_brand = defaultdict(list)
    for a in A:
        if a["brand_norm"]:
            by_brand[a["brand_norm"]].append(a)
    best_for_a = {}          # a.id -> (score, b.id) best partner among b
    best_for_b = {}          # b.id -> (score, a.id)
    found = []               # (a, b, score, guards_ok)
    for b in B:
        pool = by_brand.get(b["brand_norm"], [])
        if not pool:
            continue
        for _, score, idx in process.extract(b["title_clean"], [a["title_clean"] for a in pool], scorer=fuzz.token_sort_ratio, limit=3):
            a = pool[idx]
            if score < REVIEW:
                continue
            ok = number_tokens(a["title_clean"]) == number_tokens(b["title_clean"]) and same_size(a, b) and a["pack_count"] == b["pack_count"]
            if ok:
                found.append((a, b, score))
                if score > best_for_a.get(a["id"], (0, 0))[0]:
                    best_for_a[a["id"]] = (score, b["id"])
                if score > best_for_b.get(b["id"], (0, 0))[0]:
                    best_for_b[b["id"]] = (score, a["id"])
    stats = {"auto": 0, "review": 0}
    samples = {"auto": [], "review": []}
    conn.execute("delete from match_candidates where status in ('auto','review') and listing_a in (select id from listings where shop_id=(select id from shops where slug=%s))", (slug_a,))
    for a, b, score in found:
        mutual = best_for_a[a["id"]][1] == b["id"] and best_for_b[b["id"]][1] == a["id"]
        status = "auto" if (score >= AUTO and mutual) else "review"
        conn.execute("insert into match_candidates(listing_a,listing_b,score,status) values (%s,%s,%s,%s) on conflict do nothing", (a["id"], b["id"], score, status))
        stats[status] += 1
        if len(samples[status]) < 20 and len(samples[status]) * 7 <= stats[status]:
            samples[status].append((a["title_clean"], b["title_clean"], round(score)))
    return stats, samples, len(A), len(B)


def promote(conn):
    """Turn 'auto' pairs into canonical products and matches, once per listing."""
    n = 0
    for la, lb, in conn.execute("select listing_a,listing_b from match_candidates where status='auto' order by score desc").fetchall():
        if conn.execute("select 1 from matches where listing_id in (%s,%s)", (la, lb)).fetchone():
            continue
        brand, title, sv, su, cat = conn.execute("select brand,title,size_value,size_unit,category_id from listings where id=%s", (la,)).fetchone()
        pid = conn.execute("insert into products(category_id,brand,name,size_value,size_unit) values (%s,%s,%s,%s,%s) returning id", (cat, brand, title, sv, su)).fetchone()[0]
        for l in (la, lb):
            conn.execute("insert into matches(listing_id,product_id,confidence,confirmed_by,confirmed_at) values (%s,%s,%s,'auto',now())", (l, pid, 0.93))
        n += 1
    return n


if __name__ == "__main__":
    a, b = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ("shajgoj", "beautybooth")
    conn = db.connect()
    db.migrate(conn)
    fill_normalized(conn)
    stats, samples, na, nb = pair(conn, a, b)
    made = promote(conn)
    print(f"RESULT {a}={na} {b}={nb} auto={stats['auto']} review={stats['review']} products_created={made}")
    for k in ("auto", "review"):
        for s in samples[k]:
            print(k.upper(), s)
