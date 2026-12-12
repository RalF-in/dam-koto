import requests, re, json
UA = "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"
def get(u):
    r = requests.get(u, headers={"User-Agent": UA}, timeout=25); return r.status_code, r.text
def locs(x): return re.findall(r"<loc>([^<]+)</loc>", x)
def dump(u):
    s,h=get(u); print("=====",u,s,len(h))
    print("scripts:",[ (m[:80]) for m in re.findall(r'<script([^>]*)>',h)][:25])
    print("metas:",re.findall(r'<meta[^>]+(?:og:|product:|price)[^>]*>',h)[:15])
    for m in list(re.finditer(r'.{120}(?:price|Price|৳).{160}',h))[:8]: print("PRICE~",re.sub(r"\s+"," ",m.group(0)))
    print("api:",sorted(set(re.findall(r'https?://[a-z0-9.\-]*(?:api|cdn-api|apigw)[a-z0-9.\-/_]*',h)))[:10])
    m=re.search(r'<script id="[^"]*"[^>]*type="application/json"[^>]*>(.*?)</script>',h,re.S)
    if m: print("JSON script:",m.group(1)[:1500])
    m=re.search(r'self\.__next_f\.push',h); print("next_f" if m else "")
    return h
dump("https://www.shwapno.com/head-and-shoulders-2in1-smooth-and-silky-180ml")
s,x=get("https://www.arogga.com/sitemap/5.xml"); L=locs(x)
h=dump(L[0])
for m in list(re.finditer(r'self\.__next_f\.push\(\[1,"(.{0,3000}?)"\]\)',h,re.S))[:0]: pass
i=h.find('"price"'); print("ctx", h[max(0,i-600):i+600] if i>=0 else "no price key")
