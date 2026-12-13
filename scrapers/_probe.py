import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common
from sitemap_shop import SitemapShop
common.DELAY = 0.7
random.seed(41)
shops = [("ryans", "https://ryans.com", ["https://ryans.com/product-sitemap.xml"], None), ("gulbhahar", "https://www.gulbhahar.com", ["https://www.gulbhahar.com/sitemap/products.xml"], None),
         ("gadgetandgear", "https://gadgetandgear.com", ["https://gadgetandgear.com/sitemap.xml"], r"gadgetandgear\.com/(?!category|offers|blog|pre-order|store|brand|about|contact|terms|privacy|support)[a-z0-9-]+$")]
for slug, base, sm, keep in shops:
    f = SitemapShop(slug, base, sm, keep=keep)
    try: urls = f.product_urls()
    except Exception as e: print("CHECK", slug, "ERR", e); continue
    print("CHECK", slug, "urls", len(urls), urls[:2], flush=True)
    random.shuffle(urls); n = 0; tried = 0
    for u in urls:
        if n >= 5 or tried > 14: break
        tried += 1
        try: pg = common.fetch(u); r = f.parse(u, pg)
        except Exception as e:
            print("CHECK", slug, "skip", u[-50:], str(e)[:50]); continue
        n += 1
        t = html.unescape(re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", pg, flags=re.S)))
        i = t.find(r["title"][:20])
        marks = re.findall(r"[^.]{0,40}(?:৳|Tk\.?|BDT|Taka)\s?[\d,]{3,}[^.]{0,30}", t[max(i,0):max(i,0)+2500])[:3]
        print("CHECK", slug, r["title"][:40], "| rec", r["sale_price"], r["regular_price"], r["in_stock"], r["brand"], r["category_path"][:2], "| page", marks, flush=True)
    print("CHECK", slug, "parsed", n, "of", tried, flush=True)
