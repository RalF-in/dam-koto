import requests, re, json
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    try:
        r = requests.get(u, headers={"User-Agent": UA}, timeout=25)
        return r.status_code, r.text
    except Exception as e:
        return None, str(e)[:80]
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
def ldprod(h):
    for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', h, re.S):
        try: j=json.loads(b)
        except Exception: continue
        for i in (j if isinstance(j,list) else [j]):
            for g in [i]+(i.get("@graph",[]) if isinstance(i,dict) else []):
                if isinstance(g,dict) and g.get("@type")=="Product": return g
print("##### shwapno")
s,x=get("https://www.shwapno.com/sitemap-products-1.xml"); L=locs(x); print(s,len(L),L[:5])
for u in L[:2]+L[500:501]:
    s,h=get(u); p=ldprod(h); print(u,s,len(h),"next" if "__NEXT_DATA__" in h else "", json.dumps(p)[:700] if p else "noLD")
    m=re.search(r'__NEXT_DATA__[^>]*>(.*?)</script>',h,re.S)
    if m: print("NEXT", m.group(1)[:1500])
s,x=get("https://www.shwapno.com/sitemap-categories.xml"); C=locs(x); print("cats",len(C),[c for c in C if re.search("beauty|cosmetic|skin|hair|makeup|personal",c,re.I)][:40])
print("##### arogga")
for n in (0,5):
    s,x=get(f"https://www.arogga.com/sitemap/{n}.xml"); L=locs(x); print(n,s,len(L),L[:4])
s,x=get("https://www.arogga.com/sitemap/0.xml"); L=locs(x)
for u in L[:1]+L[300:301]:
    s,h=get(u); p=ldprod(h); print(u,s,len(h),"next" if "__NEXT_DATA__" in h else "", json.dumps(p)[:600] if p else "noLD")
    m=re.search(r'__NEXT_DATA__[^>]*>(.*?)</script>',h,re.S)
    if m: print("NEXT", m.group(1)[:2500])
print("##### makeupbd")
tot=0
s,x=get("https://makeupbd.com/sitemap.xml")
for u in locs(x):
    if "products-" in u: s,y=get(u); n=len(locs(y)); tot+=n; print(u,s,n)
print("makeupbd total",tot)
s,y=get("https://makeupbd.com/products-2026-01.xml"); u=locs(y)[0]; s,h=get(u); print(json.dumps(ldprod(h),ensure_ascii=False)[:1800])
print("##### rupchorcha")
s,x=get("https://rupchorcha.com/products.json?limit=250&page=1"); j=json.loads(x)["products"]; print(len(j)); print(json.dumps(j[0])[:900])
n=0
for pg in range(1,30):
    s,x=get(f"https://rupchorcha.com/products.json?limit=250&page={pg}"); b=json.loads(x)["products"]; n+=len(b)
    if len(b)<250: break
print("rupchorcha total",n)
print("##### more guesses")
for d in "skincarebd.com koreanbeauty.com.bd shopkoreabd.com bdskincare.com beautyofkorea.com.bd glowandglamour.com.bd naturalbeautybd.com thecosmeticsbd.com cosmeticsmartbd.com beautyland.com.bd marsbd.com sundarbd.com brandsbd.com.bd lilabd.com roshnibd.com apexbeauty.com.bd shopsukanya.com gloriousbeautybd.com wowbeautybd.com bdglow.com".split():
    s,x=get(f"https://{d}/products.json?limit=1"); print(d,s,"SHOPIFY" if s==200 and '"products"' in x else "")
