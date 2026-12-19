"""Match the same product across shops. Run after a crawl.
Steps: (1) fill size, brand and clean-title columns, (2) pair listings of two shops by brand,
name similarity and guards (same numbers, same size, same pack), (3) store pairs, auto-accept the safest.
Usage: python scrapers/match.py [shopA shopB] [--no-refresh]

Speed (35 shops is about 600 shop pairs, and the nightly job has one hour):
- each listing's title is normalized once per run, not once per comparison;
- only shops whose categories can share products are paired (no cosmetics shop against an electronics shop);
- candidates are written in batches (one round trip per batch, not per row), one transaction per shop pair;
- promote() works in memory and writes products and matches in batches."""
import sys, time
from collections import defaultdict
from rapidfuzz import fuzz, process
import db
from normalize import parse_size, pack_count, clean_title, number_tokens, norm_brand

AUTO, REVIEW = 93, 80

# Spelling variants, so "moisturising" and "moisturizer" compare equal.
SPELL = {"moisturising": "moisturizing", "moisturiser": "moisturizer", "reparing": "repairing", "nomal": "normal",
         "colour": "color", "lipcolour": "lipcolor", "matt": "matte", "johnsons": "johnson", "lipliner": "lip liner"}
# Words that do not change which product it is.
FILLER = {"variant", "usa", "poland", "facial", "face", "hair", "body", "the"}
# Shade and colour names. If each title has a different one, they are different products.
# Words that mark a variant. If only one title has one, a person must decide.
DISTINCT = {"mini", "travel", "refill", "low", "oily", "dry", "sensitive", "kit", "set", "combo", "pack", "sachet", "jar",
            "tube", "men", "women", "unscented", "scented", "light", "dark", "mild", "intense", "extra", "plus"}
SHADES = set("""honey nude sand golden shell porcelain almond acron peach fair butterscotch buttercream pecan hazelnut
henna rio paris milano monaco vienna york purple pink rose rice aloe blue black brown red ivory beige""".split())

# Which listing categories can hold the same product. Grocery shops also sell personal care (cosmetics) and small
# appliances and kitchenware (electronics, home). A pair of shops is compared only if some category of one is
# compatible with some category of the other. Clothing is never matched across shops.
COMPAT = {
    "cosmetics": {"cosmetics", "grocery"},
    "grocery": {"grocery", "cosmetics", "electronics", "home"},
    "electronics": {"electronics", "home", "grocery"},
    "home": {"home", "electronics", "grocery"},
    "books": {"books"},
}


def canon(title_clean):
    out = []
    for w in title_clean.split():
        out += SPELL.get(w, w).split()
    return out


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


_LOADED = {}
_BRANDS = {}
_SHOP_IDS = {}


def clear_cache():
    _LOADED.clear()
    _BRANDS.clear()
    _SHOP_IDS.clear()


def load(conn, slug):
    """A shop's matchable listings (cached for the run), with the canonical title worked out once.
    Clothing is browsed within a shop, not matched across shops."""
    if slug not in _LOADED:
        cur = conn.execute("""select l.id,l.shop_id,l.title,l.brand_norm,l.title_clean,l.size_value,l.size_unit,l.pack_count,c.slug cat
                              from listings l join shops s on s.id=l.shop_id join categories c on c.id=l.category_id
                              where s.slug=%s and s.active and l.title_clean is not null and c.slug <> 'clothing'
                                and l.last_seen > (select max(last_seen) from listings where shop_id = s.id) - interval '14 days'""", (slug,))
        cols = [c.name for c in cur.description]
        rows = [dict(zip(cols, r)) for r in cur.fetchall()]
        _SHOP_IDS[slug] = rows[0]["shop_id"] if rows else db.shop_id(conn, slug)
        for r in rows:
            words = canon(r["title_clean"])
            r["words"], r["wordset"], r["key"] = words, set(words), " ".join(sorted(words))
            r["numbers"] = number_tokens(r["title_clean"])
        _LOADED[slug] = rows
    return _LOADED[slug]


def brands(conn, slug):
    """listings of a shop grouped by brand, plus the strings fuzzy matching compares (cached for the run)."""
    if slug not in _BRANDS:
        by = defaultdict(list)
        for a in load(conn, slug):
            if a["brand_norm"]:
                by[a["brand_norm"]].append(a)
        _BRANDS[slug] = {k: (pool, [a["key"] for a in pool]) for k, pool in by.items()}
    return _BRANDS[slug]


def compatible(conn, slug_a, slug_b):
    ca = {r["cat"] for r in load(conn, slug_a)}
    cb = {r["cat"] for r in load(conn, slug_b)}
    return any(COMPAT.get(x, {x}) & cb for x in ca)


def pair(conn, slug_a, slug_b, existing_pairs=None):
    A, B = load(conn, slug_a), load(conn, slug_b)
    by_brand = brands(conn, slug_a)
    best_for_a = {}          # a.id -> (score, b.id) best partner among b
    best_for_b = {}          # b.id -> (score, a.id)
    found = []               # (a, b, score, guards_ok)
    for b in B:
        entry = by_brand.get(b["brand_norm"])
        if not entry:
            continue
        pool, keys = entry
        cb = b["wordset"]
        for _, score, idx in process.extract(b["key"], keys, scorer=fuzz.ratio, limit=4):
            a = pool[idx]
            ca = a["wordset"]
            ua, ub = ca - cb, cb - ca
            if ua <= FILLER and ub <= FILLER:
                score = max(score, 95)                      # only filler words differ
            elif ua & SHADES and ub & SHADES:
                continue                                    # different shades: different products
            if score < REVIEW:
                continue
            ok = a["numbers"] == b["numbers"] and same_size(a, b) and a["pack_count"] == b["pack_count"]
            if ok:
                exact = a["size_value"] is not None and b["size_value"] is not None
                rank = score + (2 if exact else 0)          # an exact known size wins ties
                found.append((a, b, score, bool((ua | ub) & DISTINCT)))
                if rank > best_for_a.get(a["id"], (0, 0))[0]:
                    best_for_a[a["id"]] = (rank, b["id"])
                if rank > best_for_b.get(b["id"], (0, 0))[0]:
                    best_for_b[b["id"]] = (rank, a["id"])
    stats = {"auto": 0, "review": 0}
    samples = {"auto": [], "review": []}
    risky_ids = set()
    rows = []
    for a, b, score, risky in found:
        mutual = best_for_a[a["id"]][1] == b["id"] and best_for_b[b["id"]][1] == a["id"]
        status = "auto" if (score >= AUTO and mutual and not risky) else "review"
        if risky:
            risky_ids |= {a["id"], b["id"]}
        rows.append((a["id"], b["id"], score, status))
        stats[status] += 1
        if len(samples[status]) < 20 and len(samples[status]) * 7 <= stats[status]:
            samples[status].append((a["title_clean"], b["title_clean"], round(score)))
    # Replace this pair's open candidates in one transaction: a cancelled run leaves the old ones in place.
    sid_a, sid_b = _SHOP_IDS[slug_a], _SHOP_IDS[slug_b]
    has_existing = existing_pairs is None or (sid_a, sid_b) in existing_pairs
    if rows or has_existing:
        with conn.transaction():
            if has_existing:
                conn.execute("""delete from match_candidates mc
                                using listings la, listings lb
                                where mc.listing_a = la.id and mc.listing_b = lb.id
                                  and mc.status in ('auto', 'review')
                                  and la.shop_id = %s and lb.shop_id = %s""", (sid_a, sid_b))
            if rows:
                conn.execute("""insert into match_candidates (listing_a, listing_b, score, status)
                                select * from unnest(%s::bigint[], %s::bigint[], %s::real[], %s::text[])
                                on conflict do nothing""",
                             ([r[0] for r in rows], [r[1] for r in rows], [float(r[2]) for r in rows], [r[3] for r in rows]))
    return stats, samples, len(A), len(B), risky_ids


def drop_risky(conn, risky_ids):
    """Earlier auto matches that the variant guard would not accept now go back to review."""
    if not risky_ids:
        return
    with conn.transaction():
        conn.execute("delete from matches where confirmed_by='auto' and listing_id = any(%s)", (list(risky_ids),))
        conn.execute("delete from products p where not exists (select 1 from matches m where m.product_id = p.id)")


def promote(conn):
    """Turn 'confirmed' and 'auto' pairs into canonical products and matches. Human-confirmed pairs
    go first so they win any tie. With three or more shops a listing may already belong to a product
    (from an earlier shop pair); then the other listing joins that product.
    Works in memory (same rules as one query per pair) and writes in batches."""
    cands = conn.execute(
        "select listing_a,listing_b,status from match_candidates where status in ('confirmed','auto') order by (status='confirmed') desc, score desc"
    ).fetchall()
    if not cands:
        return 0
    ids = list({x for la, lb, _ in cands for x in (la, lb)})
    info = {r[0]: r[1:] for r in conn.execute(
        "select id,shop_id,brand,title,size_value,size_unit,category_id from listings where id = any(%s)", (ids,))}
    prod_of, shops_in = {}, defaultdict(set)
    for lid, pid, sid in conn.execute("select m.listing_id, m.product_id, l.shop_id from matches m join listings l on l.id = m.listing_id"):
        prod_of[lid] = pid
        shops_in[pid].add(sid)
    new_products, new_matches = [], []      # products get temporary negative ids until the sequence hands out real ones
    for la, lb, status in cands:
        if la not in info or lb not in info:
            continue
        by = "human" if status == "confirmed" else "auto"
        pa, pb = prod_of.get(la), prod_of.get(lb)
        if pa and pb:
            continue                                   # both placed already; conflicts need a human
        if pa or pb:
            pid, joiner = (pa, lb) if pa else (pb, la)
            sid = info[joiner][0]
            if sid in shops_in[pid]:
                continue                               # one listing per shop per product
            prod_of[joiner] = pid
            shops_in[pid].add(sid)
            new_matches.append((joiner, pid, by))
            continue
        _, brand, title, sv, su, cat = info[la]
        pid = -(len(new_products) + 1)
        new_products.append((pid, cat, brand, title, sv, su))
        for l in (la, lb):
            prod_of[l] = pid
            shops_in[pid].add(info[l][0])
            new_matches.append((l, pid, by))
    with conn.transaction():
        real = {}
        if new_products:
            seq = conn.execute("select nextval(pg_get_serial_sequence('products','id')) from generate_series(1, %s)", (len(new_products),)).fetchall()
            real = {p[0]: s[0] for p, s in zip(new_products, seq)}
            prod_rows = [(real[p[0]],) + p[1:] for p in new_products]
            conn.execute(
                """insert into products(id,category_id,brand,name,size_value,size_unit)
                   select * from unnest(%s::bigint[],%s::int[],%s::text[],%s::text[],%s::numeric[],%s::text[])""",
                ([r[0] for r in prod_rows], [r[1] for r in prod_rows], [r[2] for r in prod_rows],
                 [r[3] for r in prod_rows], [r[4] for r in prod_rows], [r[5] for r in prod_rows]),
            )
        if new_matches:
            match_rows = [(l, real.get(p, p), 1.0 if by == "human" else 0.93, by) for l, p, by in new_matches]
            conn.execute(
                """insert into matches(listing_id,product_id,confidence,confirmed_by,confirmed_at)
                   select l,p,c,by,now() from unnest(%s::bigint[],%s::bigint[],%s::real[],%s::text[]) as t(l,p,c,by)
                   on conflict do nothing""",
                ([r[0] for r in match_rows], [r[1] for r in match_rows], [r[2] for r in match_rows], [r[3] for r in match_rows]),
            )
    print(f"listings joined to products: {len(new_matches)}")
    return len(new_products)


def main(argv):
    clear_cache()
    refresh = "--no-refresh" not in argv
    args = [a for a in argv if not a.startswith("--")]
    t0 = time.time()
    conn = db.connect()
    db.migrate(conn)
    fill_normalized(conn)
    existing_pairs = set(conn.execute("""
        select distinct la.shop_id, lb.shop_id
        from match_candidates mc
        join listings la on la.id = mc.listing_a
        join listings lb on lb.id = mc.listing_b
        where mc.status in ('auto', 'review')
    """).fetchall())
    if len(args) >= 2:
        pairs = [(args[0], args[1])]
    else:   # every compatible pair of shops that has listings, oldest shop first so new shops join existing products
        slugs = [r[0] for r in conn.execute("select s.slug from shops s where s.active and exists (select 1 from listings l where l.shop_id=s.id) order by s.id")]
        slugs = [s for s in slugs if load(conn, s)]
        every = [(a, b) for i, a in enumerate(slugs) for b in slugs[i + 1:]]
        pairs = [p for p in every if compatible(conn, *p)]
        print(f"{len(slugs)} shops with matchable listings: {len(pairs)} of {len(every)} shop pairs can share products")
    risky = set()
    for a, b in pairs:
        if not load(conn, a) or not load(conn, b):
            continue
        t = time.time()
        stats, samples, na, nb, r = pair(conn, a, b, existing_pairs=existing_pairs)
        risky |= r
        if stats["auto"] or stats["review"]:
            print(f"RESULT {a}={na} {b}={nb} auto={stats['auto']} review={stats['review']} ({time.time() - t:.1f}s)")
        for k in ("auto", "review"):
            for s in samples[k][:3]:
                print(k.upper(), s)
    print(f"pairs done in {time.time() - t0:.0f}s")
    drop_risky(conn, risky)
    # one pass at the end: pairs are taken best score first, so a third shop joins the product the first two made
    print(f"products created: {promote(conn)}")
    if refresh:
        db.refresh_site(conn)
    print(f"match finished in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main(sys.argv[1:])
