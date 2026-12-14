import requests,re,concurrent.futures as cf,os
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
def g(u):
    try: return requests.get(u,headers=H,timeout=(5,8))
    except Exception: return None
def one(d):
    out=[d]
    r=g(f"https://{d}/robots.txt")
    if r is None: return d+" unreachable"
    t=r.text if r.status_code==200 else ""
    out.append("robots%d"%r.status_code)
    out.append("CLAUDEBAN" if re.search(r"(?is)user-agent:\s*claudebot\s*\n\s*disallow:\s*/\s*\n",t) else "ok")
    out.append("starban" if re.search(r"(?im)user-agent:\s*\*\s*\n(?:.*\n)*?disallow:\s*/\s*$",t[:600]) else "")
    for p in ("/products.json?limit=1","/wp-json/wc/store/v1/products?per_page=1","/sitemap.xml","/wp-sitemap.xml","/product-sitemap.xml"):
        x=g(f"https://{d}{p}")
        out.append(p.split("?")[0]+"="+("ERR" if x is None else "%d/%s/%d"%(x.status_code,"json" if x.text.lstrip()[:1] in "[{" else "xml" if x.text.lstrip()[:1]=="<" else "?",len(x.text))))
    return " ".join(out)
import threading; threading.Timer(200,lambda:os._exit(0)).start()
D="smartdeal.com.bd organiconline.com.bd honeymart.com.bd organicfarmingbd.com foodstorebd.com sheramokam.com organicdhaka.com najjomullo.com".split()
with cf.ThreadPoolExecutor(8) as ex:
    for f in cf.as_completed([ex.submit(one,d) for d in D]): print("P",f.result(),flush=True)
os._exit(0)
