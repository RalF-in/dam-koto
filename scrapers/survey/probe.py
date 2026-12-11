"""One-off survey probe: for each candidate shop, check robots.txt, sitemap, JSON feeds, platform.
Run from GitHub Actions only (sandbox is blocked). Low rate: ~10 requests per shop."""
import json, re, sys, time
import requests

UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
CANDS = ["rosa.com.bd", "koreanshopbd.com", "www.arogga.com", "chaldal.com", "www.rokomari.com",
         "skincafebd.com", "skincafe.com.bd", "glowzabd.com", "www.daraz.com.bd", "lazzpharma.com",
         "www.shwapno.com", "bdshop.com", "thebeautyhub.com.bd", "www.priyoshop.com", "www.ajkerdeal.com",
         "kbeautybd.com", "koreanbeautybd.com", "sheba.xyz", "www.othoba.com", "www.pickaboo.com",
         "skinlab.com.bd", "www.blissbd.com", "www.beautyhouse.com.bd", "www.cosmeticsbd.com"]
s = requests.Session(); s.headers["User-Agent"] = UA

def get(url, **kw):
    time.sleep(1.5)
    try:
        return s.get(url, timeout=20, allow_redirects=True, **kw)
    except Exception as e:
        return str(e)[:80]

def short(r):
    return r if isinstance(r, str) else f"{r.status_code}"

out = []
for d in CANDS:
    row = {"domain": d}
    h = get(f"https://{d}/")
    row["home"] = short(h)
    if isinstance(h, str) or h.status_code >= 400:
        out.append(row); print(json.dumps(row), flush=True); continue
    html = h.text
    row["final_url"] = h.url
    row["platform"] = ",".join(k for k, p in {"woocommerce": "woocommerce|wp-content", "shopify": "cdn.shopify|Shopify", "nextjs": "__NEXT_DATA__|_next/", "magento": "Magento|mage/", "opencart": "catalog/view", "cloudflare": "cloudflare"}.items() if re.search(p, html + str(h.headers), re.I))
    base = h.url.split("/", 3)[:3]; base = "/".join(base)
    rb = get(base + "/robots.txt")
    row["robots"] = short(rb)
    if not isinstance(rb, str) and rb.status_code == 200:
        row["robots_disallow_all"] = bool(re.search(r"User-agent:\s*\*\s*\n(?:.*\n)*?Disallow:\s*/\s*$", rb.text, re.M | re.I))
        row["robots_sitemaps"] = re.findall(r"(?i)sitemap:\s*(\S+)", rb.text)[:5]
        row["robots_head"] = rb.text[:300]
    for name, path in [("sitemap", "/sitemap.xml"), ("wc_store", "/wp-json/wc/store/v1/products?per_page=1"), ("shopify", "/products.json?limit=1")]:
        r = get(base + path)
        row[name] = short(r)
        if not isinstance(r, str) and r.status_code == 200:
            if name == "sitemap":
                row["sitemap_locs"] = re.findall(r"<loc>([^<]+)</loc>", r.text)[:8]
            elif name == "wc_store":
                row["wc_total"] = r.headers.get("X-WP-Total")
                row["wc_sample"] = r.text[:300]
            else:
                row["shopify_sample"] = r.text[:200]
    # product sitemap guess
    for sm in row.get("sitemap_locs", [])[:8] + row.get("robots_sitemaps", []):
        if re.search(r"product", sm, re.I):
            r = get(sm)
            if not isinstance(r, str) and r.status_code == 200:
                locs = re.findall(r"<loc>([^<]+)</loc>", r.text)
                row["product_sitemap"] = sm; row["product_sitemap_count"] = len(locs); row["product_sample"] = locs[:2]
                if locs:
                    p = get(locs[0])
                    if not isinstance(p, str) and p.status_code == 200:
                        row["sample_page"] = short(p)
                        row["sample_has_jsonld_product"] = bool(re.search(r'"@type"\s*:\s*"Product"', p.text))
                        row["sample_price_meta"] = re.findall(r'(?:product:price:amount|"price")\W+([\d.,]+)', p.text)[:3]
            break
    out.append(row); print(json.dumps(row, ensure_ascii=False), flush=True)
json.dump(out, open("probe_results.json", "w"), ensure_ascii=False, indent=1)
