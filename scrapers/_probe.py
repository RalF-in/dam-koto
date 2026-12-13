import sys, re, random, time, json
sys.path.insert(0, "scrapers")
import common
from concurrent.futures import ThreadPoolExecutor
from sitemap_shop import SitemapShop
H = {"User-Agent": common.UA}
random.seed(5)
sm = """artisanbd.com deshidosh.com ananta-bd.com kaarigor.com.bd rongdhonubd.com.bd shop.rangs.com.bd ministerbd.com xiaomi-bd.com koreanmartbd.com dazzle.com.bd unimartbd.com boigharbd.com boikinibd.com wafilife.com
kitabghor.com amarboi.com regalbd.com brothersbd.com akhtar.com.bd perfumebd.com perfumesbd.com rasasibd.com eyewearbd.com priyoshopbd.com kidsworldbd.com babyshopbd.com casio.com.bd titanbd.com zahan.com lubnan.com mango-bd.com bibiyana.com""".split()
woo = "rongdhonu.com.bd himalayabd.com happybabybd.com crocsbd.com watchshop.com.bd fastrackbd.com agorabd.com richman.com.bd".split()
sh = "swissarabian.com".split()
def get(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception: return None
import requests
def do_sm(h):
    out = []
    try:
        r = get(f"https://{h}/sitemap.xml")
        if not r or r.status_code != 200: return f"SM {h} no sitemap"
        L = common.sitemap_locs(r.text)
        kids = [u for u in L if u.endswith(".xml")]
        pool = L
        if kids:
            k = [u for u in kids if re.search(r"product|item|shop|post", u, re.I) and not re.search(r"category|tag|author|brand", u, re.I)] or kids[:1]
            r2 = get(k[0]); pool = common.sitemap_locs(r2.text) if r2 else []
            out.append(f"index {len(kids)} kids, picked {k[0][-45:]} size {len(pool)}")
        else:
            out.append(f"flat {len(L)}")
        pool = [u for u in pool if not u.endswith(".xml")]
        feed = SitemapShop("x", f"https://{h}", [], category="electronics")
        good = 0; ex = []
        for u in random.sample(pool, min(4, len(pool))):
            time.sleep(0.8)
            pg = get(u)
            if not pg: continue
            try:
                rec = feed.parse(u, pg.text); good += 1
                ex.append((rec["title"][:30], rec["sale_price"], rec["brand"]))
            except Exception as e:
                ex.append(str(e)[:25])
        return f"SM {h} " + " | ".join(out) + f" | parsed {good}/4 {ex[:2]}"
    except Exception as e:
        return f"SM {h} ERR {e}"
def do_woo(h):
    r = get(f"https://{h}/wp-json/wc/store/v1/products?per_page=100")
    if not r or r.status_code != 200: return f"WOO {h} none"
    try: d = r.json()
    except Exception: return f"WOO {h} nojson"
    s = [p for p in d if p.get("on_sale")][:1] or d[:1]
    return f"WOO {h} total={r.headers.get('X-WP-Total')} " + str([(p["name"][:35], p["prices"]["price"], p["prices"]["regular_price"], p["prices"]["currency_minor_unit"], [c['name'] for c in p['categories']][:2]) for p in s])
def do_sh(h):
    n = 0; ex = None
    for pg in range(1, 40):
        r = get(f"https://{h}/products.json?limit=250&page={pg}")
        if not r or r.status_code != 200: break
        d = r.json()["products"]; n += len(d)
        ex = ex or [(p["title"][:30], p["variants"][0]["price"], p["variants"][0]["compare_at_price"], p["product_type"]) for p in d[:2]]
        if len(d) < 250: break
        time.sleep(0.5)
    return f"SH {h} {n} {ex}"
with ThreadPoolExecutor(8) as ex:
    futs = [ex.submit(f, h) for f, hs in ((do_sm, sm), (do_woo, woo), (do_sh, sh)) for h in hs]
    for f in futs: print(f.result(), flush=True)
