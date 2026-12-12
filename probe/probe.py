import requests, re, sys, json, concurrent.futures as cf
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
doms = """shwapno.com arogga.com chaldal.com www.daraz.com.bd
skincafe.com.bd skincafebd.com glowzabd.com cosmeticsbd.com bdcosmetics.com.bd
sokhi.com.bd lotusbeautybd.com beautybazar.com.bd peachybd.com glamourbd.com
vanityboxbd.com cosmetichubbd.com beautyhubbd.com.bd cosmeticsworldbd.com
lazzpharma.com unimart.com meenabazar.com agorasuperstores.com
ajkerdeal.com bagdoom.com pickaboo.com othoba.com priyoshop.com
skinfood.com.bd mamaearth.com.bd themoonlightbd.com minimalistbd.com
sheba.xyz bdshop.com glossybd.com hellobeautybd.com bellabd.com
nilkhet.com.bd cosmeticsbd.shop trendycosmeticsbd.com beautyboothbd.com
thebeautyshopbd.com yvesrocher.com.bd lakmebd.com nivea.com.bd
organicbd.com.bd naturalsbd.com herbalshopbd.com mumtahinacosmetics.com
shopz.com.bd bdmall.com.bd beautyplusbd.com koreanmart.com.bd kbeautybd.com
seoulmart.com.bd koreanbeautybd.com.bd glowbd.com.bd cosmeticszonebd.com
makeupbd.com makeup.com.bd rupchorcha.com thebodyshopbd.com bodycaregbd.com
""".split()
def get(u):
    try:
        r = requests.get(u, headers={"User-Agent": UA}, timeout=15, allow_redirects=True)
        return r.status_code, r.url, r.text[:6000], r.headers.get("content-type","")
    except Exception as e:
        return None, u, str(e)[:60], ""
def probe(d):
    out = {"d": d}
    s, url, body, ct = get(f"https://{d}/")
    out["home"] = s
    if s is None: out["err"] = body; return out
    out["final"] = url
    out["server"] = "shopify" if "cdn.shopify" in body else "woo" if "wp-content" in body else "?"
    base = re.match(r"https?://[^/]+", url).group(0)
    s, _, b, ct = get(base + "/robots.txt"); out["robots"] = (s, re.sub(r"\s+"," ",b)[:200])
    s, _, b, ct = get(base + "/products.json?limit=2")
    out["shopify"] = s if s != 200 else ("ok" if '"products"' in b else "200-nojson")
    s, _, b, ct = get(base + "/wp-json/wc/store/v1/products?per_page=1")
    out["woo"] = s if s != 200 else ("ok" if b.startswith("[") else "200-nojson")
    s, _, b, ct = get(base + "/sitemap.xml"); out["sitemap"] = (s, len(re.findall("<loc>", b)))
    return out
with cf.ThreadPoolExecutor(8) as ex:
    for r in ex.map(probe, doms):
        print(json.dumps(r, ensure_ascii=False), flush=True)
