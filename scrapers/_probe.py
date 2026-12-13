import requests, re, time, socket
from concurrent.futures import ThreadPoolExecutor
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
names = """aarong anjans artisan westecs ecstasy sailor richman rang folk infinity zahan tanjim texmart deshidosh jatra nuvo ananta bibiyana lubnan anokhi sheikh ethnic colors kaarigor rongdhonu tangailsareekutir pakiza bonoful tilottoma
ahmedamin shaadi orbit sparkle chadors mirpurbenarasi fabrilife stylo walkmax bay jennys sportsmanbd nike adidas rangs minister jamuna realme xiaomi samsung
sara skinmate kbeautybd koreanmart glowshop beautyshop makeover swisscosmetics beautyful skinnatural cosmeticsbazar applebeauty lakme loreal garnier nivea himalaya
ryanscomputers pickaboo startech computersource smartech esquire evaly priyoshop othoba bagdoom rokomari wafilife boighar boikini kitabghor amarboi bookshopbd
sheraton hatil otobi regal partex navana brothers akhtar mazharul bengal damro bestway lazzpharma squarepharma beximco ibnsina popular ace pharmacy
babyshop kidsworld mamababy toyland happybaby bdsports sportsbd gymshark crocs levis lee wrangler dazzle mango zara hm infinitimart unimart meenabazar agora
perfumes attar arabianoud perfumebd rasasi ajmal swissarabian banglaperfume nearby shoppingbd bdmall priyoshop bdshop ajkerdeal pickaboo
optimaxbd lenskart eyewear opticals watchbd watchshop timex casio fastrack titan sonata jewelry jewellerybd pandora goldplus bhuiyan
bikeshop yamaha hondabd rfl rflbd plastic bdlamp walton vision singer transtec conion jamunaelectronics""".split()
names = list(dict.fromkeys(names))
cands = []
for n in names:
    for pat in ("{}.com", "{}bd.com", "{}.com.bd", "{}-bd.com", "{}bd.com.bd", "{}.com.bd"):
        cands.append(pat.format(n))
cands = list(dict.fromkeys(cands))
def res(h):
    try: socket.gethostbyname(h); return h
    except Exception: return None
with ThreadPoolExecutor(40) as ex:
    live = [h for h in ex.map(res, cands) if h]
print("RESOLVED", len(live), flush=True)
def get(u):
    try: return requests.get(u, headers=H, timeout=12, allow_redirects=True)
    except Exception as e: return None
def probe(h):
    r = get("https://" + h + "/robots.txt") or get("https://www." + h + "/robots.txt")
    if r is None: return None
    final = re.match(r"https?://[^/]+", r.url).group(0)
    rb = r.text[:6000] if r.status_code == 200 and "html" not in r.headers.get("content-type", "") else ""
    ban = bool(re.search(r"(?im)^user-agent:\s*(claudebot|\*)\s*$(?:\n(?!user-agent).*)*?^disallow:\s*/\s*$", rb))
    out = {}
    for name, p in (("shopify", "/products.json?limit=1"), ("woo", "/wp-json/wc/store/v1/products?per_page=1"), ("sitemap", "/sitemap.xml")):
        x = get(final + p)
        if x is None: continue
        t = x.text.lstrip()[:4000]
        ok = x.status_code == 200 and ((name == "shopify" and '"products"' in t) or (name == "woo" and t.startswith("[")) or (name == "sitemap" and "<loc>" in t))
        if ok: out[name] = "OK"
        if x.headers.get("cf-mitigated"): out["CF"] = 1
    if not out: return f"{h} -> {final} robots:{r.status_code} nothing"
    return f"{h} -> {final} robots:{r.status_code}{' BANALL' if ban else ''} {out}"
with ThreadPoolExecutor(12) as ex:
    for line in ex.map(probe, live):
        if line: print("HIT", line, flush=True)
