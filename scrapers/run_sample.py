"""Fetch and parse a small sample from each shop. Prints parse results and failure counts."""
import json, random, sys
import shajgoj, beautybooth, pixie, koreanshop
from common import fetch

N = int(sys.argv[1]) if len(sys.argv) > 1 else 30
for mod in (shajgoj, beautybooth, pixie, koreanshop):
    urls = mod.product_urls()
    random.seed(7)
    sample = random.sample(urls, min(N, len(urls)))
    ok, fail, recs = 0, [], []
    for u in sample:
        try:
            recs.append(mod.parse(u, getattr(mod, "load", fetch)(u))); ok += 1
        except Exception as e:
            fail.append([u, str(e)[:120]])
    fields = ["title", "brand", "sku", "barcode", "regular_price", "sale_price", "in_stock", "rating", "image_url", "description_excerpt"]
    fill = {f: sum(1 for r in recs if r.get(f) not in (None, "")) for f in fields}
    print("SUMMARY", json.dumps({"shop": mod.__name__, "total_urls": len(urls), "ok": ok, "fail": len(fail), "field_fill": fill}))
    for f in fail[:5]:
        print("FAIL", json.dumps(f, ensure_ascii=False))
    for r in recs[:6]:
        print("REC", json.dumps({k: r[k] for k in ("title", "brand", "sku", "barcode", "regular_price", "sale_price", "in_stock", "rating")} | {"attr_keys": sorted(r["attributes"])}, ensure_ascii=False))
