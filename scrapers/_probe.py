import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common
from sitemap_shop import SitemapShop
common.DELAY = 0.7
random.seed(21)
shops = [("koreanmartbd", "https://koreanmartbd.com", ["https://koreanmartbd.com/sitemap.xml"]), ("dazzle", "https://dazzle.com.bd", ["https://dazzle.com.bd/products/sitemap.xml"]),
         ("akhtar", "https://akhtar.com.bd", ["https://akhtar.com.bd/sitemap.xml"]), ("casio", "https://casio.com.bd", ["https://casio.com.bd/sitemap.xml"])]
for slug, base, sm in shops:
    f = SitemapShop(slug, base, sm)
    try: urls = f.product_urls()
    except Exception as e: print("CHECK", slug, "ERR", e); continue
    print("CHECK", slug, "urls", len(urls), flush=True)
    random.shuffle(urls); n = 0
    for u in urls:
        if n >= 6: break
        try:
            pg = common.fetch(u); r = f.parse(u, pg)
        except Exception as e:
            continue
        n += 1
        t = html.unescape(re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", pg, flags=re.S)))
        marks = [m for m in re.findall(r"[^.]{0,40}(?:৳|Tk\.?|BDT|Taka)\s?[\d,]{3,}[^.]{0,30}", t)][:3]
        dels = re.findall(r"<(?:del|s|strike)[^>]*>(.*?)</(?:del|s|strike)>", pg, re.S)[:2]
        print("CHECK", slug, r["title"][:40], "| rec", r["sale_price"], r["in_stock"], r["category_path"][:2], "| page", marks, "| del", [re.sub(r"<[^>]+>|\s+", " ", d)[:30] for d in dels], flush=True)
