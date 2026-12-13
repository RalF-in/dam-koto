import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common
common.DELAY = 0.7
random.seed(3)
import applegadgets, ultratech, binarylogic, techland
for m in (applegadgets, ultratech, binarylogic, techland):
    try:
        urls = m.feed.product_urls(limit=400 if m is not techland else 40)
    except Exception as e:
        print("CHECK", m.feed.slug, "sitemap err", e); continue
    random.shuffle(urls)
    n = 0
    for u in urls:
        if n >= 4: break
        try:
            page = common.fetch(u); r = m.parse(u, page)
        except Exception as e:
            print("CHECK", m.feed.slug, "skip", u[-50:], str(e)[:60], flush=True); continue
        n += 1
        text = re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", page, flags=re.S))
        t = html.unescape(text)
        i = t.find(r["title"][:25])
        sn = re.findall(r"[^.]{0,50}(?:৳|Tk|BDT)\s?[\d,]{3,}[^.]{0,30}", t[i:i+1500])[:3]
        print("CHECK", m.feed.slug, r["title"][:45], "| rec", r["sale_price"], r["regular_price"], r["in_stock"], r["brand"], r["category_path"][:3], "| page:", sn, flush=True)
