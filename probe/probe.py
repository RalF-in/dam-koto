import requests, re, json
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    r = requests.get(u, headers={"User-Agent": UA}, timeout=25); return r.status_code, r.text
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
def flight(h): return "".join(re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)',h,re.S)).replace('\\"','"')
print("##### arogga cat")
s,x=get("https://www.arogga.com/sitemap/0.xml"); C=[u for u in locs(x) if "/category/beauty/" in u]; print("beauty cats",len(C),C[:40])
for u in ["https://www.arogga.com/category/beauty/6032/cleansers","https://www.arogga.com/category/beauty/6032/cleansers?page=2"]:
    s,h=get(u); f=flight(h); L=sorted(set(re.findall(r'/product/\d+/[a-z0-9\-]+',h+f)))
    print(u,s,len(h),"product links",len(L),L[:3])
    for b in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>',h,re.S):
        if "ItemList" in b: print("ItemList",b[:1200])
    for k in ('"totalPages"','"total"','"lastPage"','"per_page"','"page"'):
        m=re.search(re.escape(k)+r'.{0,60}',f); print(k,m.group(0) if m else None)
    i=f.find('"regular_price"'); print("ctx",f[max(0,i-700):i+500] if i>=0 else "none")
print("##### shwapno cat")
s,h=get("https://www.shwapno.com/cosmetics"); f=flight(h)
print("productSeName",len(re.findall('"productSeName"',f)),"seName",len(re.findall('"seName"',f)))
for k in ('"totalItems"','"totalPages"','"pageSize"','"pageNumber"','"priceValue"'):
    m=re.search(re.escape(k)+r'.{0,80}',f); print(k,m.group(0) if m else None)
i=f.find('"priceValue"'); print("ctx",f[max(0,i-900):i+400])
