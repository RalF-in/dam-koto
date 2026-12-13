import requests, re, time
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
H = {"User-Agent": UA}
hosts = """westecs.com dorjibari.com.bd anjans.com.bd artisan.com.bd rang-bd.com infinitymegamall.com lottobd.com stylo.com.bd walkmaxbd.com deshal.com.bd saralifestyle.com.bd folkbangladesh.com mayasir.com
anantagroupbd.com texmartbd.com jatrabd.com sandalbd.com tanjimbd.com chorkibd.com ethnicbd.com urbantruckbd.com sharaa.com.bd
tanishabd.com nillbd.com aranya.com.bd bibiyana.com sheikhbd.com niloybd.com nuvobd.com saranbd.com cottonclub.com.bd minimalistbd.com stepbd.com walkerbd.com colorsbd.com fashionhousebd.com""".split()
def get(u):
    try:
        return requests.get(u, headers=H, timeout=15, allow_redirects=True)
    except Exception as e:
        return type(e).__name__
for h in hosts:
    time.sleep(1)
    r = get("https://" + h + "/robots.txt")
    if isinstance(r, str):
        r = get("https://www." + h + "/robots.txt")
        if isinstance(r, str):
            print(h, "UNREACHABLE", r, flush=True); continue
    final = re.match(r"https?://[^/]+", r.url).group(0)
    rb = r.text[:4000] if r.status_code == 200 else ""
    ban = bool(re.search(r"(?im)^user-agent:\s*(claudebot|\*)\s*$(?:\n(?!user-agent).*)*?^disallow:\s*/\s*$", rb))
    out = [h, "->", final, "robots", r.status_code, "CF" if r.headers.get("cf-mitigated") else "", "BANALL" if ban else ""]
    for name, p in (("shopify", "/products.json?limit=1"), ("woo", "/wp-json/wc/store/v1/products?per_page=1"), ("woo-old", "/wp-json/wc/store/products?per_page=1"), ("sitemap", "/sitemap.xml")):
        time.sleep(1)
        x = get(final + p)
        if isinstance(x, str): out.append(name + ":ERR"); continue
        t = x.text.lstrip()[:3000]
        ok = x.status_code == 200 and ((name == "shopify" and '"products"' in t) or (name.startswith("woo") and t.startswith("[")) or (name == "sitemap" and "<loc>" in t))
        out.append(f"{name}:{x.status_code}{'OK' if ok else ''}{'CF' if x.headers.get('cf-mitigated') else ''}")
    print(*out, flush=True)
