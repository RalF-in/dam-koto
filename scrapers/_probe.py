import requests,re,json
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
def g(u):
    try: return requests.get(u,headers=H,timeout=(6,10))
    except Exception as e: return None
r=g("https://watchzonebd.com/robots.txt"); t=r.text
print("P ROBOTS2",t[700:2200],flush=True)
s=g("https://watchzonebd.com/sitemap.xml").text
locs=re.findall(r"<loc>([^<]+)</loc>",s); print("P nlocs",len(locs),flush=True)
from collections import Counter
print("P shapes",Counter(re.sub(r"[^/]+$","",u.split("com/",1)[-1]) for u in locs).most_common(8),flush=True)
prod=[u for u in locs if "/product" in u][:3] or locs[10:13]
print("P sample",prod,flush=True)
for u in prod[:2]:
    p=g(u); 
    if p is None: continue
    ld=re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>',p.text,re.S)
    print("P",u,p.status_code,len(ld),[x[:500] for x in ld[:2]],flush=True)
