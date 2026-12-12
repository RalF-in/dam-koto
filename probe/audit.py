import sys
sys.path.insert(0, "scrapers")
import shajgoj, shwapno
from common import fetch
for mod, u in [(shajgoj, "https://shop.shajgoj.com/product/wishcare-hair-growth-serum-concentrate"),
               (shajgoj, "https://shop.shajgoj.com/product/david-beckham-respect-for-men-edt"),
               (shajgoj, "https://shop.shajgoj.com/product/imagic-lip-gloss-natural-matte-04"),
               (shajgoj, "https://shop.shajgoj.com/product/elizabeth-arden-5th-avenue-night-edp"),
               (shwapno, "https://www.shwapno.com/parachute-damage-repair-shampoo-340ml"),
               (shwapno, "https://www.shwapno.com/he-achiever-perfumed-body-spray-150ml-ind"),
               (shwapno, "https://www.shwapno.com/fogg-bakhoor-m-roll-on-perfume-10-ml-ae")]:
    try:
        r = mod.parse(u, fetch(u)); print("OK", r["regular_price"], r["sale_price"], u.rsplit("/", 1)[-1])
    except Exception as e:
        print("ERR", u, e)
