import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
random.seed(8)
def get(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception: return None
def kids_of(sm):
    r = get(sm)
    return common.sitemap_locs(r.text) if r and r.status_code == 200 else []
S = {"pathokpoint": "https://pathokpoint.com/sitemap_index.xml", "boigharbd": "https://boigharbd.com/sitemap.xml", "kitabghor": "https://www.kitabghor.com/sitemap.xml", "boikinibd": "https://boikinibd.com/sitemap.xml",
 "amarboi": "https://www.amarboi.com/sitemap.xml", "wafilife": "https://www.wafilife.com/sitemap.xml", "cottonclub": "https://cottonclub.com.bd/sitemap.xml", "khaas": "https://www.khaasfood.com/sitemap.xml",
 "ministerbd": "https://ministerbd.com/sitemap.xml", "hatil": "https://hatil-image.s3.ap-southeast-1.amazonaws.com/xml_files/sitemap-bd.xml", "transcom": "https://transcomdigital.com/sitemap.xml", "brothers": "https://www.brothers.com.bd/sitemap.xml"}
for name, sm in S.items():
    L = kids_of(sm); time.sleep(0.5)
    kids = [u for u in L if u.endswith(".xml")]
    if kids:
        k = [u for u in kids if re.search(r"product|book|shop|item", u, re.I) and not re.search(r"categor|tag|author|publisher|brand", u, re.I)] or kids[:1]
        L2 = kids_of(k[0]); print("PR", name, "kids", len(kids), "pick", k[0][-50:], "size", len(L2), flush=True); L = L2
    else:
        print("PR", name, "flat", len(L), flush=True)
    L = [u for u in L if not u.endswith(".xml")]
    for u in random.sample(L, min(3, len(L))):
        time.sleep(0.7)
        r = get(u)
        if not r: continue
        t = r.text
        metas = re.findall(r'<meta[^>]+(?:property|name)="((?:og|product)[^"]*(?:price|title|brand|availability|amount)[^"]*)"[^>]+content="([^"]*)"', t)
        metas += [(b, a) for a, b in re.findall(r'<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="((?:og|product)[^"]*(?:price|title|amount)[^"]*)"', t)]
        ld = "ldjson" if "ld+json" in t else "no-ld"
        micro = re.findall(r'itemprop="(price|priceCurrency|name|brand)"[^>]*(?:content="([^"]*)")?', t)[:4]
        print("PR  ", name, u[-60:], r.status_code, ld, metas[:4], "micro", micro[:3], flush=True)
