import requests, re, json, time, random
from concurrent.futures import ThreadPoolExecutor
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
random.seed(1)
SM = {"startech": "https://www.startech.com.bd/sitemap.xml", "techland": "https://www.techlandbd.com/sitemap.xml", "pickaboo": "https://www.pickaboo.com/sitemap.xml",
 "binarylogic": "https://www.binarylogic.com.bd/sitemap.xml", "applegadgets": "https://www.applegadgetsbd.com/sitemap.xml", "potaka": "https://potakait.com/sitemap.xml",
 "transcom": "https://transcomdigital.com/sitemap.xml", "ultratech": "https://www.ultratech.com.bd/index.php?route=feed/sitemaps", "hatil": "https://hatil-image.s3.ap-southeast-1.amazonaws.com/xml_files/sitemap-bd.xml",
 "pathokpoint": "https://pathokpoint.com/sitemap_index.xml", "khaas": "https://www.khaasfood.com/sitemap.xml", "medeasy": "https://medeasy.health/sitemap.xml",
 "cottonclub": "https://cottonclub.com.bd/sitemap.xml", "deshal": "https://deshal.com.bd/sitemap.xml", "aranya": "https://aranya.com.bd/sitemap.xml", "mayasir": "https://mayasir.com/sitemap.xml"}
def get(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception as e: return None
def locs(x): return re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", x)
def prod(name):
    out = []
    r = get(SM[name]); time.sleep(0.5)
    if not r or r.status_code != 200: return f"PROBE {name}: sitemap fail"
    L = locs(r.text); kids = [u for u in L if u.endswith(".xml") or "sitemap" in u.lower() and "xml" in u.lower()]
    out.append(f"PROBE {name}: top={len(L)} children={len(kids)} e.g. {L[:3]}")
    pool = L
    if kids:
        # choose child likely product
        k = [u for u in kids if re.search(r"product|item|shop", u, re.I)] or kids
        out.append(f"  child pick {k[:4]}")
        r2 = get(k[0]); time.sleep(0.5)
        pool = locs(r2.text) if r2 and r2.status_code == 200 else []
        out.append(f"  child0 size={len(pool)} e.g. {pool[:2]}")
    pool = [u for u in pool if not u.endswith(".xml")]
    for u in random.sample(pool, min(2, len(pool))):
        time.sleep(0.7)
        r = get(u)
        if not r: out.append(f"  PAGE fail {u}"); continue
        t = r.text
        ld = []
        for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', t, re.S):
            try: ld.append(json.loads(b))
            except Exception: pass
        flat = []
        for b in ld:
            for it in (b if isinstance(b, list) else [b]):
                if isinstance(it, dict): flat += [it] + [g for g in it.get("@graph", []) if isinstance(g, dict)]
        pr = [i for i in flat if i.get("@type") == "Product" or (isinstance(i.get("@type"), list) and "Product" in i["@type"])]
        if pr:
            p = pr[0]; o = p.get("offers"); o = o[0] if isinstance(o, list) and o else o
            out.append(f"  PAGE {u[:90]} status={r.status_code} LD name={str(p.get('name'))[:40]} brand={str(p.get('brand'))[:40]} offer={json.dumps(o)[:200] if o else None}")
        else:
            out.append(f"  PAGE {u[:90]} status={r.status_code} no Product JSON-LD len={len(t)}")
        txt = re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", t, flags=re.S))
        m = re.findall(r"[^.]{0,60}(?:৳|Tk|BDT)\s?[\d,]{3,}[^.]{0,40}", txt)[:3]
        out.append(f"    shown: {m}")
    return "\n".join(out)
with ThreadPoolExecutor(5) as ex:
    for s in ex.map(prod, SM): print(s, flush=True)
