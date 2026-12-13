import requests, re, json
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
for base, h in (("https://www.lottobd.com", "grey-casual-lifestyle-shoe-for-men-8021213"), ("https://www.lottobd.com", "black-walking-shoe-for-men-8012649")):
    t = requests.get(f"{base}/products/{h}", headers=H, timeout=30).text
    print(base, h, "has 2,093:", "2,093" in t, "2,990:", "2,990" in t)
    for m in re.finditer(r'(?i)<[^>]*(price|compare)[^>]*>[^<]{0,40}', t):
        s = m.group(0)
        if re.search(r"\d", s): print("  ", s[:160])
        if m.start() > 400000: break
    print("jsonld offers:", re.findall(r'"price":\s*"?([\d.]+)', t)[:4])
d = requests.get("https://dorjibari.com.bd/products.json?limit=250", headers=H, timeout=30).json()["products"]
vs = [(p["title"], p["variants"][0]["price"], p["variants"][0]["compare_at_price"]) for p in d if p["variants"][0]["compare_at_price"] and "Gift" not in p["title"]][:5]
print("dorjibari non-gift sales:", vs)
print("dorjibari types sample:", [p["title"] for p in d[:12]])
