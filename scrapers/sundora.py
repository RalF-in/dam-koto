"""Sundora (sundora.com.bd): official luxury perfumes, skincare, and cosmetics via Shopify feed.
Filters out Sundora's non-beauty departments (toys, glassware, books) so beauty browsing stays clean and light."""
from shopify_feed import ShopifyFeed

_DROP_TYPES = {
    "TOYS",
    "TOY",
    "EDUCATIONAL TOYS",
    "BUILDING BLOCKS",
    "GLASSWARE",
    "BOOK",
    "BOOKS",
    "TABLEWARE",
    "KITCHENWARE",
    "CAR AIR FRESHENER",
    "AIR FRESHENER",
}


def _keep_beauty(p):
    pt = (p.get("product_type") or "").strip().upper()
    vendor = (p.get("vendor") or "").strip().upper()
    if pt in _DROP_TYPES or vendor == "LEGO":
        return False
    return True


def _brand(p):
    v = (p.get("vendor") or "").strip()
    return v or None


feed = ShopifyFeed("sundora", "https://sundora.com.bd", keep=_keep_beauty, brand=_brand, category="cosmetics")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
