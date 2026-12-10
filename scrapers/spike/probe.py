"""Throwaway spike: probe candidate shops and report how their product data can be collected.

Run: python scrapers/spike/probe.py [--out report.json]
Only touches public pages, honours robots.txt, and waits between requests.
"""
import argparse, json, re, sys, time, urllib.robotparser
from urllib.parse import urljoin, urlparse

import requests

UA = "DuperMartSpike/0.1 (price comparison research; contact via github.com/RalF-in/duper-mart)"
DELAY = 2.0
LIMIT = 50

# Candidates are guesses to be verified by this probe; unreachable ones are simply reported.
CANDIDATES = [
    {"name": "Shajgoj", "category": "cosmetics", "base": "https://shop.shajgoj.com"},
    {"name": "Beautybooth BD", "category": "cosmetics", "base": "https://beautybooth.com.bd"},
    {"name": "Skin Cafe", "category": "cosmetics", "base": "https://skincafebd.com"},
    {"name": "Kay Kraft", "category": "clothing", "base": "https://www.kaykraft.com"},
    {"name": "Aarong", "category": "clothing", "base": "https://www.aarong.com"},
]

s = requests.Session()
s.headers["User-Agent"] = UA


def get(url, **kw):
    time.sleep(DELAY)
    try:
        return s.get(url, timeout=25, **kw)
    except Exception as e:  # network errors are data for the report
        return e


def probe(c):
    base = c["base"].rstrip("/")
    r = {"name": c["name"], "category": c["category"], "base": base, "notes": []}
    resp = get(base + "/robots.txt")
    rp = urllib.robotparser.RobotFileParser()
    if isinstance(resp, Exception):
        r["reachable"] = False
        r["error"] = str(resp)[:200]
        return r
    r["reachable"] = True
    r["robots_status"] = resp.status_code
    rp.parse(resp.text.splitlines() if resp.status_code == 200 else [])
    allowed = lambda path: rp.can_fetch(UA, base + path)
    r["robots_excerpt"] = resp.text[:400] if resp.status_code == 200 else ""

    home = get(base + "/")
    html = home.text if not isinstance(home, Exception) else ""
    r["home_status"] = getattr(home, "status_code", None)
    r["platform_hints"] = sorted(set(re.findall(r"woocommerce|wp-content|cdn\.shopify\.com|magento|__NEXT_DATA__|cloudflare", html, re.I)))[:6]

    # 1. WooCommerce Store API
    path = "/wp-json/wc/store/v1/products?per_page=%d" % LIMIT
    if allowed(path):
        w = get(base + path)
        if not isinstance(w, Exception) and w.status_code == 200:
            try:
                items = w.json()
                r["woo_store_api"] = {"ok": True, "count": len(items), "sample": [
                    {"name": i.get("name"), "url": i.get("permalink"),
                     "price": i.get("prices", {}).get("price"), "regular": i.get("prices", {}).get("regular_price"),
                     "sale": i.get("prices", {}).get("sale_price"), "in_stock": i.get("is_in_stock"),
                     "brands": [b.get("name") for b in i.get("brands", [])] if i.get("brands") else None}
                    for i in items[:5]]}
                r["best_method"] = "woo_store_api"
            except Exception:
                r["woo_store_api"] = {"ok": False}
        else:
            r["woo_store_api"] = {"ok": False, "status": getattr(w, "status_code", None)}
    # 2. Shopify
    if allowed("/products.json"):
        sh = get(base + "/products.json?limit=%d" % LIMIT)
        if not isinstance(sh, Exception) and sh.status_code == 200 and "products" in sh.text[:50]:
            ps = sh.json().get("products", [])
            r["shopify"] = {"ok": True, "count": len(ps), "sample": [{"title": p["title"], "vendor": p.get("vendor"), "price": p["variants"][0]["price"], "compare_at": p["variants"][0].get("compare_at_price")} for p in ps[:5]]}
            r.setdefault("best_method", "shopify_json")
    # 3. Sitemap + JSON-LD
    sm = get(base + "/sitemap.xml") if allowed("/sitemap.xml") else None
    if sm is not None and not isinstance(sm, Exception) and sm.status_code == 200:
        locs = re.findall(r"<loc>([^<]+)</loc>", sm.text)
        r["sitemap"] = {"urls": len(locs), "product_like": [u for u in locs if "product" in u.lower()][:5]}
        prod = next((u for u in locs if "/product/" in u), None)
        if prod and allowed(urlparse(prod).path):
            p = get(prod)
            if not isinstance(p, Exception):
                ld = re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', p.text, re.S)
                r["jsonld_on_product_page"] = any('"Product"' in b for b in ld)
                r["sample_product_url"] = prod
    r.setdefault("best_method", "html_parse_needed")
    return r


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="spike-report.json")
    a = ap.parse_args()
    report = [probe(c) for c in CANDIDATES]
    with open(a.out, "w") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    for r in report:
        print(f"{r['name']:16} reachable={r.get('reachable')} method={r.get('best_method')} robots={r.get('robots_status')} err={r.get('error','')[:60]}")
    for r in report:
        print("REPORT " + json.dumps(r, ensure_ascii=False))
