"""Survey probe round 2: deeper look at shortlisted shops. Run from GitHub Actions only."""
import json, re, time
import requests
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
s = requests.Session(); s.headers["User-Agent"] = UA

def get(url, t=30):
    time.sleep(1.5)
    try: return s.get(url, timeout=t)
    except Exception as e: return str(e)[:100]
ok = lambda r: not isinstance(r, str) and r.status_code == 200
locs = lambda x: re.findall(r"<loc>([^<]+)</loc>", x)

def ld_product(html):
    for b in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.S):
        if '"Product"' in b:
            try:
                j = json.loads(b)
            except Exception:
                return b[:400]
            items = j if isinstance(j, list) else j.get("@graph", [j])
            for it in items:
                if isinstance(it, dict) and it.get("@type") == "Product":
                    o = it.get("offers"); o = o[0] if isinstance(o, list) and o else o
                    return {"name": it.get("name"), "sku": it.get("sku"), "gtin": it.get("gtin13") or it.get("gtin"), "brand": it.get("brand"), "offers": o}
    return None

SHOPIFY = ["pixielabellabangladesh.com", "glowzabd.com", "www.glowzabd.com"]
SITEMAP = {"koreanshopbd.com": "https://koreanshopbd.com/sitemap.xml", "www.arogga.com": "https://www.arogga.com/sitemap/0.xml",
           "www.shwapno.com": "https://www.shwapno.com/sitemap-products-1.xml", "othoba.com": "https://othoba.com/sitemap.xml",
           "www.daraz.com.bd": "https://www.daraz.com.bd/sitemap-product-all-1.xml.gz"}
for d in ["pixielabellabangladesh.com", "glowzabd.com", "chaldal.com", "www.chaldal.com", "skincafe.com", "bellabd.com", "thebellabd.com", "sarabeauty.com.bd", "www.rokomari.com"]:
    r = get(f"https://{d}/robots.txt", 25)
    print("HOME", d, r if isinstance(r, str) else (r.status_code, r.url, r.text[:250].replace("\n", " | ")), flush=True)

for d in SHOPIFY[:2]:
    r = get(f"https://{d}/products.json?limit=250&page=1")
    if ok(r):
        try:
            prods = r.json()["products"]
        except Exception:
            print("SHOPIFY", d, "not json", r.text[:100]); continue
        total = len(prods); pg = 1
        while len(prods) == 250 and pg < 40:
            pg += 1; r = get(f"https://{d}/products.json?limit=250&page={pg}")
            if not ok(r): break
            prods = r.json()["products"]; total += len(prods)
        first = r.json()["products"][:1] if ok(r) else []
        rr = get(f"https://{d}/products.json?limit=2")
        print("SHOPIFY", d, "total", total, "sample", json.dumps(rr.json()["products"][:1], ensure_ascii=False)[:900] if ok(rr) else rr, flush=True)
    else:
        print("SHOPIFY", d, r if isinstance(r, str) else r.status_code, flush=True)
    rb = get(f"https://{d}/robots.txt")
    print("ROBOTS", d, rb.text[:600].replace("\n", " | ") if ok(rb) else rb, flush=True)

for d, sm in SITEMAP.items():
    rb = get(f"https://{d}/robots.txt")
    print("ROBOTS", d, rb.text[:500].replace("\n", " | ") if ok(rb) else rb, flush=True)
    r = get(sm)
    if not ok(r): print("SM", d, r if isinstance(r, str) else r.status_code); continue
    try: txt = r.text
    except Exception: txt = ""
    L = locs(txt)
    prod = [u for u in L if re.search(r"product|/p/|/item", u, re.I) and not u.endswith((".xml", ".gz"))]
    print("SM", d, "locs", len(L), "prodlike", len(prod), "sample", L[:3], flush=True)
    for u in prod[:2]:
        p = get(u)
        if ok(p):
            print("PAGE", u, "len", len(p.text), "ldjson", ld_product(p.text), "price_hits", re.findall(r'(?:"price"|"salePrice"|"sale_price"|"mrp")\W{1,4}([\d.,]+)', p.text)[:6], flush=True)
        else:
            print("PAGE", u, p if isinstance(p, str) else p.status_code, flush=True)

# woocommerce cosmeticsbd
r = get("https://cosmeticsbd.com/wp-json/wc/store/v1/products?per_page=2")
print("WC cosmeticsbd total", r.headers.get("X-WP-Total") if ok(r) else r, r.text[:600] if ok(r) else "", flush=True)
r = get("https://cosmeticsbd.com/wp-json/wc/store/v1/products/categories?per_page=40")
print("WC cats", [(c["name"], c["count"]) for c in r.json()][:40] if ok(r) else r, flush=True)
