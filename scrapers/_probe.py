import sys, re, random, time, html, json
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
random.seed(4)
def get(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception as e: return None
for h in ["ryans.com", "www.ryans.com", "othoba.com", "mavuris.com", "gulbhahar.com", "nymistore.com", "gadgetandgear.com"]:
    r = get(f"https://{h}/robots.txt")
    print("PR", h, "robots", r.status_code if r else None, (re.sub(r"\s+", " ", r.text[:500]) if r is not None and r.status_code == 200 else ""), flush=True)
    for p in ["/sitemap.xml", "/products.json?limit=2"]:
        x = get(f"https://{h}{p}")
        if x is None: print("PR", h, p, "none"); continue
        t = x.text.lstrip()
        L = common.sitemap_locs(t) if "<loc>" in t else []
        extra = ""
        if p.startswith("/products") and '"products"' in t[:200]:
            n = 0
            for pg in range(1, 30):
                rr = get(f"https://{h}/products.json?limit=250&page={pg}")
                if not rr: break
                d = rr.json()["products"]; n += len(d)
                if len(d) < 250: break
                time.sleep(0.5)
            extra = f"SHOPIFY total {n} sample {[(q['title'][:30], q['variants'][0]['price'], q['variants'][0]['compare_at_price']) for q in d[:2]]}"
        print("PR", h, p, x.status_code, "locs", len(L), L[:3], extra, flush=True)
