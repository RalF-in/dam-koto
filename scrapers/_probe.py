import requests, re, json
H = {"User-Agent": "DamKotoBot/0.1 (price comparison; contact via github.com/RalF-in/dam-koto)"}
for base in ["https://diamu.com.bd", "https://otobi.com", "https://bigbasket.com.bd", "https://smartbd.com"]:
    d = requests.get(f"{base}/wp-json/wc/store/v1/products?per_page=100&page=2", headers=H, timeout=30).json()
    s = [p for p in d if p.get("on_sale") and p["prices"]["price"] != p["prices"]["regular_price"]][:2]
    for p in s:
        t = requests.get(p["permalink"], headers=H, timeout=30).text
        m = re.findall(r"<(?:del|ins)[^>]*>.{0,160}?</(?:del|ins)>", re.sub(r"\s+", " ", t))[:3]
        print("CHECK", base, p["name"][:40], p["prices"]["price"], p["prices"]["regular_price"], p["prices"]["currency_minor_unit"], "|", [re.sub(r"<[^>]+>", "", x) for x in m], flush=True)
