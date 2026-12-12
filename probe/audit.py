import re, sys, json, html as H
sys.path.insert(0, "scrapers")
import common, shajgoj, shwapno
from common import fetch, jsonld_blocks, find_type
common.DELAY = 0.5
def text(h):
    t = H.unescape(re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S))
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t))
for u in ["https://shop.shajgoj.com/product/wishcare-hair-growth-serum-concentrate",
          "https://shop.shajgoj.com/product/nature-beauty-sweet-cherry-tinted-lip-balm",
          "https://shop.shajgoj.com/product/david-beckham-respect-for-men-edt",
          "https://shop.shajgoj.com/product/imagic-lip-gloss-natural-matte-04"]:
    h = fetch(u)
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', h, re.S)
    p = shajgoj._find_product(json.loads(m.group(1)))
    ld = find_type(jsonld_blocks(h), "Product") or {}
    print("SJ", u.rsplit("/",1)[-1], {k: v for k, v in p.items() if re.search(r"price|sale|discount|offer|flash|campaign|deal", k)}, "LD", (ld.get("offers") or {}).get("price"))
    print("SJTEXT", re.findall(r"৳\s*[\d,]+", text(h))[:6])
urls = shwapno.product_urls()
n = 0
for u in urls[:400]:
    try:
        h = fetch(u)
    except Exception:
        continue
    f = shwapno._flight(h)
    m = re.search(r'"price":\{[^{}]*\}', f)
    if m and re.search(r'"discountAmountValue":[1-9]', m.group(0)):
        print("SW", u, m.group(0)[:400])
        print("SWTEXT", re.findall(r"৳\s*[\d,.]+", text(h))[:6])
        n += 1
        if n >= 4: break
print("SW scanned done", n)
