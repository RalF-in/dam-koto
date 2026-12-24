"""Fabrilife (fabrilife.com): Bangladeshi apparel brand via product sitemap + schema.org Product JSON-LD."""
from sitemap_shop import SitemapShop

feed = SitemapShop(
    "fabrilife",
    "https://fabrilife.com",
    ["https://fabrilife.com/sitemap-products.xml"],
    category="clothing",
    keep=r"/product/",
    brand=lambda _title: "Fabrilife",
)
product_urls, parse = feed.product_urls, feed.parse
