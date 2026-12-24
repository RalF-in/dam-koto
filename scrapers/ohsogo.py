"""Ohsogo (ohsogo.com): skincare, cosmetics, and personal care in Bangladesh via Shopify feed."""
from shopify_feed import ShopifyFeed


def _brand(p):
    v = (p.get("vendor") or "").strip()
    return v or None


feed = ShopifyFeed("ohsogo", "https://www.ohsogo.com", brand=_brand, category="cosmetics")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
