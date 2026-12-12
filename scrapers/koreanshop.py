"""Korean Shop Bangladesh (koreanshopbd.com): single sitemap -> product page -> JSON-LD Product."""
from common import fetch, sitemap_locs, to_taka, excerpt, jsonld_blocks, find_type, new_record, embedded_prices

BASE = "https://koreanshopbd.com"


def product_urls(limit=None):
    urls = [u for u in sitemap_locs(fetch(BASE + "/sitemap.xml")) if "/product/" in u]
    return urls[:limit] if limit else urls


def parse(url, html):
    ld = find_type(jsonld_blocks(html), "Product")
    if not ld:
        raise ValueError("no JSON-LD Product")
    offer = ld.get("offers") or {}
    if isinstance(offer, list):
        offer = offer[0] if offer else {}
    rec = new_record("koreanshop", url)
    rec["title"] = (ld.get("name") or "").strip()
    rec["sku"] = ld.get("sku") or None
    b = ld.get("brand")
    rec["brand"] = b.get("name") if isinstance(b, dict) else b
    rec["category_path"] = [ld["category"]] if ld.get("category") else []
    img = ld.get("image")
    rec["image_url"] = img[0] if isinstance(img, list) and img else img
    rec["description_excerpt"] = excerpt(ld.get("description"))
    price = to_taka(offer.get("price"))
    # JSON-LD carries the list price; the discounted price is discountPrice in the app data
    ep = embedded_prices(html, url.rstrip("/").rsplit("/", 1)[-1], "discountPrice", "price")
    rec["regular_price"], rec["sale_price"] = ep if ep else (price, price)
    rec["in_stock"] = "InStock" in str(offer.get("availability", "")) if offer else None
    ar = ld.get("aggregateRating") or {}
    rec["rating"] = ar.get("ratingValue")
    ship = offer.get("shippingDetails") or {}
    rec["attributes"] = {k: v for k, v in {
        "shipping_fee": to_taka((ship.get("shippingRate") or {}).get("value")),
        "review_count": ar.get("reviewCount")}.items() if v not in (None, "")}
    rec["raw"] = {"jsonld": ld}
    if not rec["title"] or price is None:
        raise ValueError("missing title or price")
    return rec
