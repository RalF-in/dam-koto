import re, sys, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (compatible; DamKotoBot/0.1)"}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode("utf-8", "replace")
u = "https://koreanshopbd.com/product/cos-de-baha-gn-galactomyces-94-serum-30ml"
h = get(u).replace('\\"', '"')
for m in list(re.finditer(r'"discountPrice"', h))[:3]:
    print("CTX:", h[m.start()-700:m.end()+300].replace("\n", " "))
    print("-----")
m = re.search(r'Resurfacing Serum 30ml', h)
if m: print("RES:", h[m.start()-500:m.end()+600])
slugs = re.findall(r'"slug":"([^"]+)"', h)
print("SLUGS", slugs[:20])
