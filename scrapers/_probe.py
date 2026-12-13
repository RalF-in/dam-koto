import requests, re, time
from concurrent.futures import ThreadPoolExecutor
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
hosts = """startech.com.bd ryanscomputers.com techlandbd.com pickaboo.com globalbrand.com.bd binarylogic.com.bd ultratech.com.bd skyland.com.bd vibegaming.com.bd potakait.com gadgetandgear.com applegadgetsbd.com diamu.com.bd waltonbd.com visionbd.com singerbd.com transcomdigital.com hellogadget.com.bd smartbd.com techbari.com.bd computervillage.com.bd gadgetboddaa.com mobilemart.com.bd mobiledokan.co richo.com.bd bdshop.com jbbd.com.bd
meenaclick.com agoralimited.com chaldal.com shwapno.com khaasfood.com unimart.com unimartbd.com ekhonibazar.com sodaicom.com bigbasket.com.bd kazifarms.com
lazzpharma.com medeasy.health ezzyhealth.com osudpotro.com pharmacy.com.bd medimart.com.bd
boibazar.com boighar.com pathokpoint.com bookbd.com.bd boikini.com
otobi.com hatil.com regalfurniturebd.com partexfurniture.com furniture.com.bd bdstall.com getit.com.bd
westecs.com www.westecs.com anjans.com www.anjans.com bayfootwear.com bayfootwearltd.com apexfootwear.com stylo.com.bd stylofootwear.com walkmax.com.bd leatherbd.com fashionbd.com.bd ananta.com.bd folk.com.bd
zahanbd.com texmartbd.com tanjimbd.com jatra.com.bd cottonclub.com.bd deshal.com.bd aranya.com.bd mayasir.com anjansbd.com brandsbd.com carnivalbd.com fabrilife.com
sheinbd.com sailorbd.com sailor.com.bd cats-eye.com.bd catseyebd.com amarshop.com.bd localstore.com.bd
skincafe.com.bd skinfood.com.bd bangladeshfragrance.com perfumebd.com attarbd.com apple-bd.com skincarebd.com.bd mamaearth.com.bd glamourbd.com thebeautybd.com beautyhubbd.com cosmeticsbd.com.bd shopnow.com.bd chorkibd.com bonjourbd.com bdbeauty.com.bd kikbd.com ssbdcosmetics.com
hellomom.com.bd babyshopbd.com momsbaby.com.bd kidzbd.com
sports bdsportsshop.com toysbd.com toybazaar.com.bd
dazzlebd.com ajkerdeal.com ajkerdeal bagdoom.com bagdoom.com.bd""".split()
hosts = [h for h in dict.fromkeys(hosts) if "." in h]
def get(u):
    try: return requests.get(u, headers=H, timeout=15, allow_redirects=True)
    except Exception as e: return type(e).__name__
def probe(h):
    time.sleep(0.3)
    r = get("https://" + h + "/robots.txt")
    if isinstance(r, str):
        r = get("https://www." + h + "/robots.txt")
        if isinstance(r, str): return f"{h} UNREACHABLE"
    final = re.match(r"https?://[^/]+", r.url).group(0)
    rb = r.text[:6000] if r.status_code == 200 and "html" not in r.headers.get("content-type", "") else ""
    ban = bool(re.search(r"(?im)^user-agent:\s*(claudebot|\*)\s*$(?:\n(?!user-agent).*)*?^disallow:\s*/\s*$", rb))
    out = [h, "->", final.replace("https://", ""), f"robots:{r.status_code}", "CF" if r.headers.get("cf-mitigated") else "", "BANALL" if ban else ""]
    for name, p in (("shopify", "/products.json?limit=1"), ("woo", "/wp-json/wc/store/v1/products?per_page=1"), ("sitemap", "/sitemap.xml")):
        time.sleep(0.5)
        x = get(final + p)
        if isinstance(x, str): out.append(name + ":ERR"); continue
        t = x.text.lstrip()[:4000]
        ok = x.status_code == 200 and ((name == "shopify" and '"products"' in t) or (name == "woo" and t.startswith("[")) or (name == "sitemap" and "<loc>" in t))
        out.append(f"{name}:{x.status_code}{'OK' if ok else ''}{'CF' if x.headers.get('cf-mitigated') else ''}")
    sm = re.findall(r"(?im)^sitemap:\s*(\S+)", rb)
    if sm: out.append("smap=" + sm[0])
    return " ".join(str(o) for o in out if o != "")
with ThreadPoolExecutor(6) as ex:
    for line in ex.map(probe, hosts): print(line, flush=True)
