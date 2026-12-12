"""Shajgoj shop (shop.shajgoj.com): product sitemap -> product page -> __NEXT_DATA__ + JSON-LD."""
import json, re
from common import fetch, sitemap_locs, to_taka, excerpt, jsonld_blocks, find_type, new_record

BASE = "https://shop.shajgoj.com"


def product_urls(limit=None):
    out = []
    for sm in sitemap_locs(fetch(BASE + "/sitemap.xml")):
        if "sitemap-products" in sm:
            # the sitemap double-encodes Bangla slugs (%25e0...), which 404s; decode one level
            out += [u.replace("%25", "%") for u in sitemap_locs(fetch(sm)) if "/product/" in u]
            if limit and len(out) >= limit:
                break
    return out[:limit] if limit else out


def _find_product(node):
    """Find the product dict inside __NEXT_DATA__ without hard-coding the path."""
    if isinstance(node, dict):
        if "sale_price" in node and "slug" in node and "name" in node:
            return node
        for v in node.values():
            r = _find_product(v)
            if r:
                return r
    elif isinstance(node, list):
        for v in node:
            r = _find_product(v)
            if r:
                return r
    return None


def parse(url, html):
    rec = new_record("shajgoj", url)
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    p = _find_product(json.loads(m.group(1))) if m else None
    ld = find_type(jsonld_blocks(html), "Product") or {}
    if not p and not ld:
        raise ValueError("no product data")
    p = p or {}
    rec["title"] = p.get("name") or ld.get("name")
    rec["sku"] = str(p.get("sku") or p.get("default_sku") or ld.get("sku") or "") or None
    rec["barcode"] = p.get("barcode") or None
    rec["brand"] = (ld.get("brand") or {}).get("name") if isinstance(ld.get("brand"), dict) else ld.get("brand")
    rec["category_path"] = [ld["category"]] if ld.get("category") else []
    img = ld.get("image")
    rec["image_url"] = img[0] if isinstance(img, list) and img else img
    rec["description_excerpt"] = excerpt(p.get("short_description") or p.get("description") or ld.get("description"))
    # sale_price stays filled in after a sale ends, so only use it while has_sale is on; the JSON-LD
    # offer carries the price the page actually shows, and wins when present.
    regular = to_taka(p.get("price"))
    sale = to_taka(p.get("sale_price")) if (p.get("has_sale") or p.get("has_flash_sale")) else regular
    offer = ld.get("offers") or {}
    if isinstance(offer, list):
        offer = offer[0] if offer else {}
    shown = to_taka(offer.get("price"))
    if shown:
        sale = shown
    if regular is None:
        regular = sale
    rec["regular_price"] = max(regular, sale) if regular and sale else regular
    rec["sale_price"] = sale
    st = p.get("stock")
    rec["in_stock"] = (st > 0) if isinstance(st, (int, float)) else None
    rec["rating"] = p.get("average_rating")
    rec["attributes"] = {k: p.get(k) for k in ("size", "weight", "ingredients", "how_to_use", "discount", "discount_amount",
                                                "free_shipping", "color_name", "has_sale", "sale_end_date") if p.get(k) not in (None, "")}
    rec["raw"] = {"next_product": p, "jsonld": ld}
    return rec
