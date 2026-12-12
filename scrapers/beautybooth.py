"""Beautybooth BD: product sitemap -> product page -> JSON-LD Product."""
from common import fetch, sitemap_locs, to_taka, excerpt, jsonld_blocks, find_type, new_record, embedded_prices

BASE = "https://beautybooth.com.bd"


def product_urls(limit=None):
    urls = [u for u in sitemap_locs(fetch(BASE + "/sitemap/products.xml")) if "/product/" in u]
    return urls[:limit] if limit else urls


def parse(url, html):
    ld = find_type(jsonld_blocks(html), "Product")
    if not ld:
        raise ValueError("no JSON-LD Product")
    rec = new_record("beautybooth", url)
    offer = ld.get("offers") or {}
    if isinstance(offer, list):
        offer = offer[0] if offer else {}
    rec["title"] = ld.get("name")
    rec["sku"] = str(ld.get("sku")) if ld.get("sku") else None
    b = ld.get("brand")
    rec["brand"] = b.get("name") if isinstance(b, dict) else b
    rec["image_url"] = ld.get("image")
    rec["description_excerpt"] = excerpt(ld.get("description"))
    # JSON-LD "price" is the list (struck-through) price; the selling price is main_price in the app data
    list_price = to_taka(offer.get("price"))
    ep = embedded_prices(html, url.rstrip("/").rsplit("/", 1)[-1], "main_price", "stroked_price")
    rec["regular_price"], rec["sale_price"] = ep if ep else (list_price, list_price)
    rec["in_stock"] = "InStock" in str(offer.get("availability", "")) if offer else None
    rec["attributes"] = {"product_id": ld.get("productID")}
    rec["raw"] = {"jsonld": ld}
    return rec
