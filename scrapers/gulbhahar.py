"""Gulbhahar (gulbhahar.com): Dhakai jamdani and designer sarees, salwar suits, juttis and bags. Product sitemap, JSON-LD price."""
from sitemap_shop import SitemapShop

feed = SitemapShop("gulbhahar", "https://www.gulbhahar.com", ["https://www.gulbhahar.com/sitemap/products.xml"], category="clothing")
product_urls, parse = feed.product_urls, feed.parse
