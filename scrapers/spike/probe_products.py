"""Throwaway spike step 2: fetch a few real product pages and report where price data lives."""
import json, re, time
import requests

UA = "DuperMartSpike/0.1 (price comparison research; contact via github.com/RalF-in/duper-mart)"
s = requests.Session(); s.headers["User-Agent"] = UA
SITEMAPS = {
    "Shajgoj": "https://shop.shajgoj.com/sitemap-products/0",
    "Beautybooth BD": "https://beautybooth.com.bd/sitemap/products.xml",
}

def get(u):
    time.sleep(2)
    return s.get(u, timeout=25)

for name, sm in SITEMAPS.items():
    out = {"name": name, "sitemap": sm}
    try:
        r = get(sm); out["sitemap_status"] = r.status_code
        locs = re.findall(r"<loc>([^<]+)</loc>", r.text)
        out["sitemap_urls"] = len(locs)
        out["pages"] = []
        for u in locs[:3]:
            p = get(u); t = p.text
            ld = [b for b in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', t, re.S) if "Product" in b]
            nd = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', t, re.S)
            out["pages"].append({
                "url": u, "status": p.status_code, "len": len(t),
                "jsonld_product": ld[0][:900] if ld else None,
                "next_data_has_price": bool(nd and re.search(r'"(price|salePrice|sale_price|mrp)"', nd.group(1))),
                "next_data_excerpt": (re.findall(r'"(?:name|title|brand|price|sale_price|mrp|salePrice|discount)":[^,]{1,60}', nd.group(1))[:12] if nd else None),
                "all_keys": sorted(set(re.findall(r'"([A-Za-z_]{2,30})":', nd.group(1))))[:300] if nd else sorted(set(re.findall(r'"([A-Za-z_@]{2,30})":', " ".join(ld))))[:120],
                "og_price": re.findall(r'<meta[^>]+(?:price|product:)[^>]*>', t)[:4],
            })
    except Exception as e:
        out["error"] = str(e)[:200]
    print("REPORT2 " + json.dumps(out, ensure_ascii=False))
