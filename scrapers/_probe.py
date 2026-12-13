import requests, re, concurrent.futures as cf
H={"User-Agent":"DamKotoBot/1.0 (+https://dam-koto.dam-koto-bd.workers.dev)"}
C={
"grocery":"meenabazar.com.bd agorasuperstores.com ghorerbazar.com sodai.com.bd bazarnao.com egrocerybd.com chaldal.com bdshop.com kutumbari.com organicbd.com rootsorganicbd.com sasto.com.bd pranfoods.net mysoftheart.com greenfarmbd.com freshbazar.com.bd shoppingbd.com.bd paikarishop.com amarbazar.com.bd khaasfood.com meenaclick.com foodcourtbd.com eatsmartbd.com deshiorganic.com sundarbanorganic.com kazibazar.com.bd",
"books":"wafilife.com boighar.com puthi.com ittadi.com bookshopbd.com banglabook.org kitabghor.com bookbd.com.bd rokomari.com dhakabooks.com bdbooks.com.bd prothoma.com seba-prokashoni.com anyaprokash.com boipotro.com bookfair.com.bd bornomalabd.com amarboi.com bookworm.com.bd kitabbd.com",
"home":"rflbestbuy.com regalfurniture.com partexstar.com navanafurniture.com bdcomfort.com vision.com.bd gazi.com.bd marcelbd.com fresh.com.bd furniture.com.bd durbarfurniture.com eurekabd.com dhakacomfort.com bashundharaltd.com kitchenbd.com decorbd.com homeshopbd.com bdhomeshop.com brothersfurniture.com.bd shopnofurniture.com tkfurniture.com.bd bedbathbd.com kitchenhutbd.com pran-rfl.com jamunaelectronics.com walton.com.bd sharifhome.com nasirfurniture.com bengalfurniture.com.bd",
"watches":"watchbd.com.bd watchlandbd.com chronowatchbd.com timezonebd.com wristwatchbd.com watchmartbd.com tokyowatchbd.com timeless.com.bd titan.co.in swatch-bd.com fossilbd.com sonatabd.com watchstorebd.com watchzone.com.bd watchhouse.com.bd timeboxbd.com orientwatchbd.com seikobd.com citizenwatchbd.com bdwatchshop.com watchcornerbd.com tickntockbd.com",
"elec":"pickaboo.com mi.com gadgetboddaa.com bdmobilehub.com mobilemartbd.com gadgetbd.com.bd daraz.com.bd bdstall.com shopbd.com.bd realmebd.com appleshopbd.com samsungshopbd.com mobileshopbd.com dhakamobile.com smartphonebd.com gadgetnest.com.bd laptopbd.com.bd pcbuilder.com.bd tech-land.com.bd potakait.com bdshop24.com creatus.com.bd skybd.net mobiledokan.co ucc.com.bd",
}
def probe(a):
    cat,d=a
    out=[]
    for host in (d,"www."+d):
        try:
            r=requests.get(f"https://{host}/robots.txt",headers=H,timeout=(6,8),allow_redirects=True)
        except Exception as e:
            continue
        rt=r.text if r.status_code==200 else ""
        ban=bool(re.search(r"(?is)user-agent:\s*(claudebot|damkotobot|\*)[^\n]*\n(?:(?!user-agent).*\n)*?\s*disallow:\s*/\s*$",rt,re.M))
        res=[host,"robots",r.status_code,"BAN" if ban else "ok"]
        for p in ("/products.json?limit=1","/wp-json/wc/store/v1/products?per_page=1","/sitemap.xml","/sitemap_index.xml"):
            try:
                x=requests.get(f"https://{host}{p}",headers=H,timeout=(6,8))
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
