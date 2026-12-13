import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common
common.DELAY = 0.7
random.seed(31)
import hatil, transcom, khaas, ministerbd
for m in (hatil, transcom, khaas, ministerbd):
    f = m.feed
    try: urls = f.product_urls()
    except Exception as e: print("CHECK", f.slug, "ERR", e); continue
    print("CHECK", f.slug, "urls", len(urls), flush=True)
    random.shuffle(urls); n = 0; tried = 0
    for u in urls:
        if n >= 5 or tried > 14: break
        tried += 1
        try: pg = common.fetch(u); r = f.parse(u, pg)
        except Exception as e: continue
        n += 1
        t = html.unescape(re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", pg, flags=re.S)))
        i = t.find(r["title"][:20])
        marks = re.findall(r"[^.]{0,40}(?:৳|Tk\.?|BDT|Taka)\s?[\d,]{3,}[^.]{0,30}", t[max(i,0):max(i,0)+2500])[:3]
        print("CHECK", f.slug, r["title"][:40], "| rec", r["sale_price"], r["regular_price"], r["in_stock"], r["brand"], r["category_path"][:2], "| page", marks, flush=True)
    print("CHECK", f.slug, "parsed", n, "of", tried, flush=True)
