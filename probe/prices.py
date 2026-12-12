import sys
sys.path.insert(0, "scrapers")
import beautybooth, koreanshop
from common import fetch
bb = [u for u in beautybooth.product_urls()][:0]
tests = [(beautybooth, "https://beautybooth.com.bd/product/wishcare-hair-growth-serum-concentrate-30ml"),
         (beautybooth, "https://beautybooth.com.bd/product/the-ordinary-glycolic-acid-7-toner-110ml"),
         (koreanshop, "https://koreanshopbd.com/product/cos-de-baha-gn-galactomyces-94-serum-30ml"),
         (koreanshop, "https://koreanshopbd.com/product/aprilskin--calendula-10-pha--aha-resurfacing-serum-30ml")]
urls = beautybooth.product_urls()
tests += [(beautybooth, u) for u in urls[100:130]]
for mod, u in tests:
    try:
        r = mod.parse(u, fetch(u))
        print("OK", r["regular_price"], r["sale_price"], u.rsplit("/", 1)[-1][:60])
    except Exception as e:
        print("ERR", u, e)
