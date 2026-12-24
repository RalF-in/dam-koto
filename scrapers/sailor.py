"""Sailor (sailor.clothing): Bangladeshi fashion brand via sitemap + schema.org Product JSON-LD."""
from sitemap_shop import SitemapShop

feed = SitemapShop(
    "sailor",
    "https://sailor.clothing",
    ["https://sailor.clothing/sitemap.xml"],
    category="clothing",
    keep=r"/details/",
    brand=lambda _title: "Sailor",
)
product_urls, parse = feed.product_urls, feed.parse
