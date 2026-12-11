"""Survey probe round 3: dump full field samples for the two shortlisted shops. GitHub Actions only."""
import json, re, time, requests
s = requests.Session(); s.headers["User-Agent"] = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    time.sleep(1.5); return s.get(u, timeout=30)
# Pixie La Bella (Shopify)
r = get("https://pixielabellabangladesh.com/products.json?limit=4")
for p in r.json()["products"]:
    p["body_html"] = p["body_html"][:150]
    print("PIXIE", json.dumps(p, ensure_ascii=False)[:2200], flush=True)
print("PIXIE_ROBOTS", get("https://pixielabellabangladesh.com/robots.txt").text[:2500].replace("\n", " | "), flush=True)
# a product sold out / on sale count in first 250
r = get("https://pixielabellabangladesh.com/products.json?limit=250")
ps = r.json()["products"]
print("PIXIE_STATS", len(ps), "compare_at", sum(1 for p in ps if any(v.get("compare_at_price") for v in p["variants"])),
      "barcode", sum(1 for p in ps if any(v.get("barcode") for v in p["variants"])),
      "multi_variant", sum(1 for p in ps if len(p["variants"]) > 1),
      "types", sorted({p["product_type"] for p in ps})[:30], "vendors", sorted({p["vendor"] for p in ps})[:40], flush=True)
# Korean Shop BD
sm = get("https://koreanshopbd.com/sitemap.xml").text
urls = [u for u in re.findall(r"<loc>([^<]+)</loc>", sm) if "/product/" in u]
print("KSB_URLS", len(urls), urls[:3], flush=True)
for u in urls[5:8]:
    h = get(u).text
    for b in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', h, re.S):
        print("KSB_LD", b[:2500], flush=True)
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', h, re.S)
    print("KSB_NEXT", bool(m), len(m.group(1)) if m else 0, flush=True)
    for k in ("originalPrice", "regularPrice", "mrp", "discount", "salePrice", "sellingPrice", "compare", "barcode", "ean", "size", "volume"):
        for mm in list(re.finditer(r'.{60}"%s"\s*:\s*[^,}]{0,40}' % k, h))[:2]:
            print("KSB_KEY", k, mm.group(0)[-160:].replace("\n", " "), flush=True)
    print("KSB_META", re.findall(r'<meta[^>]+(?:price|product)[^>]*>', h)[:6], flush=True)
print("CHALDAL_ROBOTS", get("https://chaldal.com/robots.txt").text[:1500].replace("\n", " | "), flush=True)
