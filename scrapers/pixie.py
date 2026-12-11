"""Pixie La Bella (pixielabellabangladesh.com): a Shopify store. Its public /products.json feed lists every product
with prices, so one request returns up to 250 products and no product page is fetched.
Each product's JSON is cached by product_urls() and handed to parse() through load()."""
import json, re
from common import fetch, to_taka, excerpt, new_record

BASE = "https://pixielabellabangladesh.com"
_CACHE = {}


def product_urls(limit=None):
    page = 1
    while True:
        batch = json.loads(fetch(f"{BASE}/products.json?limit=250&page={page}"))["products"]
        for p in batch:
            _CACHE[f"{BASE}/products/{p['handle']}"] = json.dumps(p)
        if len(batch) < 250 or (limit and len(_CACHE) >= limit):
            break
        page += 1
    urls = list(_CACHE)
    return urls[:limit] if limit else urls


def load(url):
    return _CACHE[url]          # already downloaded by product_urls()


def brand_from(title, tags):
    """The feed has no brand field (vendor is the shop). Use the longest short tag the title starts with,
    else the first word (or 'X & Y' for names like Dot & Key). A wrong guess only means no match."""
    t = title.lower()
    hits = [g for g in tags if g and len(g.split()) <= 4 and t.startswith(g.lower() + " ")]
    if hits:
        return max(hits, key=len).strip()
    w = title.split()
    if len(w) >= 3 and w[1] == "&":
        return " ".join(w[:3])
    return w[0] if w else None


def parse(url, text):
    p = json.loads(text)
    vs = p.get("variants") or []
    if not vs:
        raise ValueError("no variants")
    avail = [v for v in vs if v.get("available")]
    rep = min(avail or vs, key=lambda v: float(v["price"]))      # cheapest purchasable variant
    price, cmp_ = to_taka(rep["price"]), to_taka(rep.get("compare_at_price"))
    rec = new_record("pixie", url)
    rec["title"] = p["title"].strip()
    rec["sku"] = str(p["id"])
    rec["brand"] = brand_from(rec["title"], p.get("tags") or [])
    ptype = p.get("product_type") or ""
    rec["category_path"] = [x.strip() for x in reversed(ptype.split(" in "))] if ptype else []
    imgs = p.get("images") or []
    rec["image_url"] = imgs[0]["src"] if imgs else None
    rec["description_excerpt"] = excerpt(p.get("body_html"))
    rec["regular_price"] = cmp_ if cmp_ and cmp_ > price else price
    rec["sale_price"] = price
    rec["in_stock"] = bool(avail)
    rec["attributes"] = {"tags": p.get("tags"), "updated_at": p.get("updated_at"),
                         "variants": [{"title": v["title"], "price": to_taka(v["price"]), "compare_at": to_taka(v.get("compare_at_price")),
                                       "available": v.get("available")} for v in vs][:60]}
    rec["raw"] = {"shopify": {k: p.get(k) for k in ("id", "handle", "title", "vendor", "product_type", "tags", "updated_at")}}
    return rec
