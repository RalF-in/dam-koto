import requests,json,re,os,threading
threading.Timer(120,lambda:os._exit(0)).start()
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
r=requests.get("https://organiconline.com.bd/wp-json/wc/store/v1/products?per_page=100",headers=H,timeout=(5,15)).json()
n=0
for p in r:
    if p["prices"]["price"]!=p["prices"]["regular_price"] and n<2:
        n+=1
        t=requests.get(p["permalink"],headers=H,timeout=(5,15)).text
        txt=re.sub(r"<[^>]+>"," ",t); i=txt.find("৳")
        m=re.findall(r"(?:৳|Tk\.?|BDT)\s*[\d,]+(?:\.\d+)?",txt)[:8]
        print("P",p["name"][:50],p["prices"]["price"],p["prices"]["regular_price"],"PAGE",m,flush=True)
os._exit(0)
