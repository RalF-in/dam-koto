import requests, re, json
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    try:
        r = requests.get(u, headers={"User-Agent": UA}, timeout=20)
        return r.status_code, r.text
    except Exception as e:
        return None, str(e)[:80]
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
def ld(html):
    out=[]
    for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', html, re.S):
        try: out.append(json.loads(b))
        except Exception: pass
    return out
def types(h):
    t=[]
    for b in ld(h):
        for i in (b if isinstance(b,list) else [b]):
            if isinstance(i,dict):
                t.append(i.get("@type"))
                for g in i.get("@graph",[]) or []:
                    if isinstance(g,dict): t.append(g.get("@type"))
    return t
for d in "www.shwapno.com www.arogga.com glamourbd.com glossybd.com makeupbd.com cosmeticsbd.shop cosmeticsworldbd.com kbeautybd.com beautyboothbd.com www.minimalistbd.com rupchorcha.com www.unimart.com lazzpharma.com bdmall.com.bd".split():
    print("=====", d)
    s, x = get(f"https://{d}/sitemap.xml"); L = locs(x) if s == 200 else []
    print("sitemap", s, len(L), L[:8])
    prods = [u for u in L if "product" in u.lower()]
    sub = []
    for u in (prods or L)[:1]:
        s2, x2 = get(u); l2 = locs(x2) if s2 == 200 else []
        print(" sub", u, s2, len(l2), l2[:3]); sub = l2
    cand = [u for u in sub if not u.endswith(".xml")][:1]
    if not cand and L and not any(u.endswith(".xml") for u in L): cand = L[:1]
    for u in cand:
        s3, h = get(u)
        print(" page", u, s3, "types", types(h), "next" if "__NEXT_DATA__" in h else "", "og:price" if "product:price" in h else "")
        for b in ld(h):
            for i in (b if isinstance(b,list) else [b]):
                for g in ([i] + (i.get("@graph",[]) if isinstance(i,dict) else [])):
                    if isinstance(g,dict) and g.get("@type")=="Product": print("  PRODUCT", json.dumps(g)[:500])
for d in ["chaldal.com","www.daraz.com.bd"]:
    s, x = get(f"https://{d}/robots.txt"); print("=== robots", d, s); print(x[:1800])
for u in ["https://www.daraz.com.bd/terms-of-use/","https://chaldal.com/terms","https://chaldal.com/terms-and-conditions","https://www.daraz.com.bd/terms-and-conditions/"]:
    s, x = get(u); t = re.sub(r"<[^>]+>"," ",x); print("TERMS", u, s, len(t))
    for m in re.finditer(r"[^.]{0,200}(scrap|crawl|robot|automated|spider|data mining)[^.]{0,200}", t, re.I): print("  >", re.sub(r"\s+"," ",m.group(0))[:400])
