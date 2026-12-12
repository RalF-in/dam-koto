"""Arogga (arogga.com): an online pharmacy whose /category/beauty/... pages carry a schema.org ItemList of Products
(price, stock, brand, image, rating) in their HTML. robots.txt allows crawling. The sitemap lists the category pages;
product_urls() reads each beauty category once and caches every product JSON, so no product page is fetched.
Each category list shows only its first 30 products, so coverage is the best sellers of 220 leaf categories."""
import json, re
from common import fetch, sitemap_locs, to_taka, new_record

BASE = "https://www.arogga.com"
_CACHE = {}


def _items(html):
    for b in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.S):
        try:
            j = json.loads(b)
        except json.JSONDecodeError:
            continue
        ent = (j.get("mainEntity") if isinstance(j, dict) else None) or {}
        for it in ent.get("itemListElement", []) if isinstance(ent, dict) else []:
            if isinstance(it.get("item"), dict) and it["item"].get("@type") == "Product":
                yield it["item"]


def product_urls(limit=None):
    cats = [u for u in sitemap_locs(fetch(BASE + "/sitemap/0.xml")) if "/category/beauty/" in u]
    for c in cats:
        try:
            for item in _items(fetch(c)):
                _CACHE.setdefault(item["url"], json.dumps(item))
        except Exception as e:
            print("category failed", c, str(e)[:80], flush=True)
        if limit and len(_CACHE) >= limit:
            break
    urls = list(_CACHE)
    return urls[:limit] if limit else urls


def load(url):
    return _CACHE[url]


def parse(url, text):
    it = json.loads(text)
    offer = it.get("offers") or {}
    if isinstance(offer, list):
        offer = offer[0] if offer else {}
    price = to_taka(offer.get("price"))
    if not it.get("name") or not price:
        raise ValueError("missing name or price")
    rec = new_record("arogga", url)
    rec["title"] = it["name"].strip()
    rec["sku"] = str(it.get("sku")) if it.get("sku") is not None else None
    b = it.get("brand")
    rec["brand"] = (b.get("name") if isinstance(b, dict) else b) or None
    rec["category_path"] = [it["category"]] if it.get("category") else []
    img = it.get("image")
    rec["image_url"] = img[0] if isinstance(img, list) and img else img
    rec["regular_price"] = rec["sale_price"] = price      # the list data carries only the current price
    rec["in_stock"] = "InStock" in str(offer.get("availability", ""))
    ar = it.get("aggregateRating") or {}
    rec["rating"] = ar.get("ratingValue")
    rec["attributes"] = {k: v for k, v in {"review_count": ar.get("reviewCount")}.items() if v}
    rec["raw"] = {"jsonld": it}
    return rec
