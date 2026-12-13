import requests, re
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
for base in ["https://diamu.com.bd", "https://otobi.com", "https://bigbasket.com.bd", "https://smartbd.com"]:
    d = requests.get(f"{base}/wp-json/wc/store/v1/products?per_page=100&page=2", headers=H, timeout=30).json()
    s = [p for p in d if p.get("on_sale") and p["prices"]["price"] != p["prices"]["regular_price"]][:2]
    for p in s:
        t = requests.get(p["permalink"], headers=H, timeout=30).text
        mu = int(p["prices"]["currency_minor_unit"])
        f = lambda v: f"{int(v)/10**mu:,.0f}" if mu == 0 else f"{int(v)/10**mu:,.2f}"
        a, b = f(p["prices"]["price"]), f(p["prices"]["regular_price"])
        i = t.find(a)
        print("CHECK", base, p["name"][:35], "sale", a, "in page", a in t, "regular", b, "in page", b in t, "|", re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t[max(0,i-250):i+120]))[-200:], flush=True)
