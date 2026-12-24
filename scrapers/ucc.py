"""UCC (ucc.com.bd): authorized national distributor of laptops, monitors, and PC components via sitemap + JSON-LD."""
import re
from sitemap_shop import SitemapShop


def _brand(title):
    words = re.sub(r"[^\w &.'-]", " ", title or "").split()
    return words[0] if words else None


feed = SitemapShop(
    "ucc",
    "https://www.ucc.com.bd",
    ["https://www.ucc.com.bd/sitemaps/product-sitemap.xml"],
    category="electronics",
    brand=_brand,
)
product_urls, parse = feed.product_urls, feed.parse
