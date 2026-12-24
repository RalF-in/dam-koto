"""Computer Village (computervillage.com.bd): major Bangladeshi PC, laptop & tech retailer via sitemap + JSON-LD."""
import re
from sitemap_shop import SitemapShop


def _brand(title):
    words = re.sub(r"[^\w &.'-]", " ", title or "").split()
    return words[0] if words else None


feed = SitemapShop(
    "computervillage",
    "https://www.computervillage.com.bd",
    ["https://www.computervillage.com.bd/sitemaps/product-sitemap.xml"],
    category="electronics",
    brand=_brand,
)
product_urls, parse = feed.product_urls, feed.parse
