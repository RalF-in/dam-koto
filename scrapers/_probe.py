import requests, re, concurrent.futures as cf
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
C={"w":"watchzonebd.com shopz.com.bd cartup.com thetimezone.com.bd meenabazar.com agorasuperstores.com.bd chaldal.com shwapno.com sodai.com.bd pandamart.com.bd"}
def probe(a):
    cat,d=a
    out=[]
    for host in (d,"www."+d):
        try:
            r=requests.get(f"https://{host}/robots.txt",headers=H,timeout=(5,6),allow_redirects=True)
        except Exception as e:
            continue
        rt=r.text if r.status_code==200 else ""
        ban=bool(re.search(r"(?is)user-agent:\s*(claudebot|damkotobot|\*)[^\n]*\n(?:(?!user-agent).*\n)*?\s*disallow:\s*/\s*$",rt,re.M))
        res=[host,"robots",r.status_code,"BAN" if ban else "ok"]
        for p in ("/products.json?limit=1","/wp-json/wc/store/v1/products?per_page=1","/sitemap.xml","/sitemap_index.xml"):
            try:
                x=requests.get(f"https://{host}{p}",headers=H,timeout=(5,6))
                t=x.text[:200].replace("\n"," ")
                kind="json" if x.text.lstrip()[:1] in "[{" else ("xml" if "<" in x.text[:50] else "?")
                res.append(f"{p.split('?')[0]}={x.status_code}/{kind}")
            except Exception as e:
                res.append(f"{p.split('?')[0]}=ERR")
        return cat,res
    return cat,[d,"unreachable"]
import os, threading
threading.Timer(300, lambda: os._exit(0)).start()
jobs=[(c,d) for c,v in C.items() for d in v.split()]
ex=cf.ThreadPoolExecutor(16)
fs=[ex.submit(probe,j) for j in jobs]
for f in cf.as_completed(fs):
    cat,res=f.result()
    print("P",cat," ".join(map(str,res)),flush=True)
os._exit(0)
