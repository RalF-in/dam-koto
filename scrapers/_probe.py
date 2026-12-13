import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
def get(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception as e: return None
for h in ["kurtiistic.com", "blucheez.fashion", "epharma.com.bd", "othoba.com", "www.othoba.com"]:
    r = get(f"https://{h}/robots.txt")
    print("PR", h, "robots", r.status_code if r is not None else None, re.sub(r"\s+", " ", r.text[:300]) if r is not None and r.status_code == 200 else "", flush=True)
    for p, k in (("/products.json?limit=2", "shopify"), ("/wp-json/wc/store/v1/products?per_page=2", "woo"), ("/sitemap.xml", "sitemap")):
        x = get(f"https://{h}{p}")
        if x is None: print("PR", h, k, "none"); continue
        t = x.text.lstrip()[:3000]
        ok = (k == "shopify" and '"products"' in t) or (k == "woo" and t.startswith("[")) or (k == "sitemap" and "<loc>" in t)
        L = common.sitemap_locs(x.text) if k == "sitemap" and ok else []
        print("PR", h, k, x.status_code, "OK" if ok else "", len(L), L[:3], flush=True)
x = get("https://othoba.com/sitemap.xml"); print("PR othoba sitemap raw", x.status_code if x is not None else None, re.sub(r"\s+", " ", x.text[:500]) if x is not None else "")
x = get("https://othoba.com/zays-handcrafted-real-pati-degine-premium-leather-bifold-wallet-for-men-and-women-super-slim-durable-stylish-short-wallet-best-quality-in-bangladesh-zays-330693")
if x is not None:
    t = x.text; print("PR othoba product", x.status_code, "ld" if "ld+json" in t else "no-ld", re.findall(r'"@type":\s*"Product"', t)[:1], re.findall(r'"price":\s*"?([\d.]+)', t)[:3])
    ld = re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', t, re.S); print("PR othoba ld", re.sub(r"\s+", " ", ld[0])[:500] if ld else None)
