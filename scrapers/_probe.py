import requests,re,os,threading
threading.Timer(100,lambda:os._exit(0)).start()
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
r=requests.get("https://organiconline.com.bd/wp-json/wc/store/v1/products?per_page=100",headers=H,timeout=(5,15)).json()
p=[x for x in r if x["prices"]["price"]!=x["prices"]["regular_price"]][0]
print("P",p["name"][:40],p["prices"]["price"],p["prices"]["regular_price"],p["price_html"][:300],flush=True)
t=requests.get(p["permalink"],headers=H,timeout=(5,15)).text
for m in re.finditer(r"(<del.*?</ins>)",t,re.S):
    print("P PAGE",re.sub(r"\s+"," ",re.sub(r"<[^>]+>"," ",m.group(1)))[:120],flush=True); break
os._exit(0)
