import requests, re, json
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
for base in ("https://dorjibari.com.bd", "https://www.lottobd.com"):
    r = requests.get(base + "/robots.txt", headers=H, timeout=20)
    print("=====", base, "robots\n", r.text[:1500])
    n = 0; sale = 0; samples = []
    for page in range(1, 40):
        d = requests.get(f"{base}/products.json?limit=250&page={page}", headers=H, timeout=30).json()["products"]
        n += len(d)
        for p in d:
            v = p["variants"][0]
            if v.get("compare_at_price") and float(v["compare_at_price"]) > float(v["price"]):
                sale += 1
                if len(samples) < 3: samples.append((p["title"], v["price"], v["compare_at_price"], f"{base}/products/{p['handle']}"))
        if len(d) < 250: break
    print(base, "products", n, "on sale", sale, samples)
    print("types", sorted({p.get('product_type') for p in d})[:25])
for base in ("https://artisan.com.bd", "https://bibiyana.com"):
    for p in ("/products.json?limit=1", "/wp-json/wc/store/v1/products?per_page=1", "/sitemap.xml"):
        x = requests.get(base + p, headers=H, timeout=20)
        print(base, p, x.status_code, x.headers.get("content-type"), x.text[:150].replace("\n", " "))
