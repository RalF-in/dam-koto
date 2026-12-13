import requests, re, json, time
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
def g(u):
    try: return requests.get(u, headers=H, timeout=25)
    except Exception as e: return None
for base in ["https://gadgetandgear.com", "https://furniture.com.bd"]:
    n = 0; sale = 0; ex = None; types = {}
    for pg in range(1, 60):
        r = g(f"{base}/products.json?limit=250&page={pg}")
        if not r or r.status_code != 200: break
        try: d = r.json()["products"]
        except Exception: break
        n += len(d)
        for p in d:
            v = p["variants"][0]
            types[p.get("product_type")] = types.get(p.get("product_type"), 0) + 1
            if v.get("compare_at_price") and float(v["compare_at_price"]) > float(v["price"]):
                sale += 1; ex = ex or (p["title"], v["price"], v["compare_at_price"], p["handle"])
        if len(d) < 250: break
        time.sleep(1)
    print("SHOPIFY", base, n, "sale", sale, ex, sorted(types.items(), key=lambda x: -x[1])[:8], flush=True)
for base in ["https://smartbd.com", "https://diamu.com.bd", "https://otobi.com", "https://kidzbd.com", "https://thebeautybd.com", "https://ekhonibazar.com", "https://bigbasket.com.bd", "https://unimartbd.com", "https://perfumebd.com", "https://babyshopbd.com"]:
    r = g(f"{base}/wp-json/wc/store/v1/products?per_page=100")
    if not r or r.status_code != 200 or not r.text.lstrip().startswith("["):
        print("WOO-NO", base, r.status_code if r else None); continue
    d = r.json(); tot = r.headers.get("X-WP-Total"); sale = [p for p in d if p.get("on_sale")]
    print("WOO", base, "total", tot, "sample", [(p["name"][:40], p["prices"]["price"], p["prices"]["regular_price"], p["prices"]["currency_minor_unit"], [c["name"] for c in p["categories"]][:2]) for p in (sale[:2] or d[:2])], flush=True)
    time.sleep(1)
