"""Gadget & Gear (gadgetandgear.com): Apple authorized reseller & multi-brand gadgets via sitemap + JSON-LD."""
from sitemap_shop import SitemapShop

feed = SitemapShop(
    "gadgetandgear",
    "https://gadgetandgear.com",
    ["https://gadgetandgear.com/sitemap.xml"],
    category="electronics",
    keep=r"/product/",
)
product_urls, parse = feed.product_urls, feed.parse
