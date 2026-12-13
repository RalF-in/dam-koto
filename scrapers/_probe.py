import requests,re
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
def g(u):
    try: return requests.get(u,headers=H,timeout=(6,10))
    except Exception as e: return None
for d in ("watchzonebd.com","cartup.com"):
    r=g(f"https://{d}/robots.txt"); print("P",d,"ROBOTS",(r.text[:700] if r is not None else None),flush=True)
    r=g(f"https://{d}/sitemap.xml"); print("P",d,"SITEMAP",(r.text[:600] if r is not None else None),flush=True)
r=g("https://watchzonebd.com/products.json?limit=2"); print("P wz products",(r.text[:600] if r is not None else None),flush=True)
