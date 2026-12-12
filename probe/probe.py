import requests, re, json, time
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    time.sleep(0.5); r = requests.get(u, headers={"User-Agent": UA}, timeout=25); return r.status_code, r.text
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
def flight(h): return "".join(re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)',h,re.S)).replace('\\"','"')
print("##### arogga item")
s,h=get("https://www.arogga.com/category/beauty/6032/cleansers")
for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>',h,re.S):
    if "ItemList" in b:
        j=json.loads(b); items=j["mainEntity"]["itemListElement"]; print(len(items)); print(json.dumps(items[0],ensure_ascii=False)[:1500]); print(json.dumps(items[1])[:900])
s,x=get("https://www.arogga.com/sitemap/0.xml"); C=[u for u in locs(x) if "/category/beauty/" in u]
seen=set(); n=0
for u in C[:40]:
    s,h=get(u)
    for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>',h,re.S):
        if "ItemList" in b:
            for it in json.loads(b)["mainEntity"]["itemListElement"]: seen.add(it["item"]["url"])
print("unique products from first 40 beauty cats",len(seen))
print("##### shwapno")
KW="shampoo|conditioner|hair|face|skin|cream|lotion|serum|lip|makeup|mascara|foundation|sunscreen|sun-|body-wash|soap|cleanser|toner|perfume|deodorant|nail|kajal|eye|beauty|moistur|scrub|mask|powder|gel|oil"
tot=0; hit=[]
for n in range(1,31):
    s,x=get(f"https://www.shwapno.com/sitemap-products-{n}.xml"); L=locs(x) if s==200 else []
    tot+=len(L); hit+=[u for u in L if re.search(KW,u.split("/")[-1])]
print("shwapno total",tot,"keyword hits",len(hit))
import random; random.seed(3)
for u in random.sample(hit,5)+hit[:1]:
    s,h=get(u); f=flight(h)
    m=re.search(r'\{"@context":"https://schema.org","@type":"Product".*?"offers":\{.*?\}\}',f)
    bc=re.findall(r'"@type":"ListItem","name":"([^"]+)"',f)
    print(u,s,"BC",bc[:4]); print("  LD",m.group(0)[:700] if m else None)
    m=re.search(r'"price":\{"price":"[^}]*\}',f); print("  PRICE",m.group(0) if m else None)
disc=[]
for u in hit[:400]:
    pass
