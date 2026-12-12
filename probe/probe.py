import requests, re, json
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    r = requests.get(u, headers={"User-Agent": UA}, timeout=25); return r.status_code, r.text
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
s,h=get("https://www.shwapno.com/head-and-shoulders-2in1-smooth-and-silky-180ml")
chunks="".join(re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)',h,re.S)).replace('\\"','"')
print("flight len",len(chunks))
for k in ('"price"','"regularPrice"','"salePrice"','"oldPrice"','"brand','"categor','"sku"','"stock'):
    for m in list(re.finditer(re.escape(k),chunks))[:2]: print(k,"->",chunks[max(0,m.start()-200):m.start()+300].replace("\n"," "))
print("##### shwapno brands/cats")
s,x=get("https://www.shwapno.com/sitemap-brands.xml"); B=locs(x); print(len(B),B[:30])
s,x=get("https://www.shwapno.com/sitemap-catalogs.xml"); print("catalogs",len(locs(x)),locs(x)[:5])
s,h=get("https://www.shwapno.com/cosmetics"); ch="".join(re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)',h,re.S)).replace('\\"','"')
print("cosmetics page",s,len(h),"product-slugs:",len(set(re.findall(r'"slug":"([a-z0-9\-]+)"',ch))), re.findall(r'"slug":"([a-z0-9\-]+)"',ch)[:10])
print("##### arogga")
cats=[]
for n in range(0,23):
    s,x=get(f"https://www.arogga.com/sitemap/{n}.xml"); L=locs(x) if s==200 else []
    pr=[u for u in L if "/product/" in u]; ca=[u for u in L if "/category/" in u]
    print(n,s,len(L),"products",len(pr),"cats",len(ca)); cats+=ca
print([c for c in cats if re.search("beauty|skin|cosmetic|hair|personal|makeup|care",c,re.I)][:40])
s,x=get("https://www.arogga.com/sitemap/5.xml"); P=[u for u in locs(x) if "/product/" in u]
import random; random.seed(1)
for u in random.sample(P,6):
    s,h=get(u); m=re.search(r'"@type":"Product".*?"category":"([^"]*)"',h); print(u,s,m.group(1) if m else None)
