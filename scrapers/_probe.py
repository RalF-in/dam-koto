import requests,json,collections,os,threading
threading.Timer(200,lambda:os._exit(0)).start()
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
for d in ("organiconline.com.bd","organicfarmingbd.com","foodstorebd.com"):
    try:
        r=requests.get(f"https://{d}/wp-json/wc/store/v1/products?per_page=100",headers=H,timeout=(5,15))
        tot=r.headers.get("X-WP-Total"); ps=r.json()
    except Exception as e:
        print("P",d,"ERR",e,flush=True); continue
    cats=collections.Counter(c["name"] for p in ps for c in p.get("categories",[]))
    print("P",d,"TOTAL",tot,"PRICECUR",ps[0]["prices"].get("currency_code"),ps[0]["prices"].get("currency_minor_unit"),flush=True)
    print("P",d,"CATS",dict(cats.most_common(25)),flush=True)
    for p in ps[:30]:
        pr=p["prices"]; print("P",d,"|",p["name"][:60],"|",[c["name"] for c in p["categories"]][:2],"|",pr["price"],pr["regular_price"],flush=True)
os._exit(0)
