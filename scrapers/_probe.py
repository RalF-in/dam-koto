import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common, requests, startech
common.DELAY = 0.8
random.seed(11)
H = {"User-Agent": common.UA}
cats = startech.top_categories(common.fetch(startech.BASE + "/"))
print("CHECK startech top categories", len(cats), [c.rsplit("/", 1)[-1] for c in cats])
page = common.fetch(cats[0] + "?limit=90&page=1")
cs = startech.cards(page)
print("CHECK first cat", cats[0], "cards", len(cs), re.findall(r"\((\d+) Pages?\)", page))
disc = [c for c in cs if c[4]][:4] + random.sample(cs, 2)
for url, name, img, price, old, stock in disc:
    t = common.fetch(url)
    txt = html.unescape(re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", t, flags=re.S)))
    i = max(txt.find("Regular Price") - 60, 0)
    print("CHECK", name[:45], "| listing", price, old, stock, "| detail:", txt[i:i+150], flush=True)
