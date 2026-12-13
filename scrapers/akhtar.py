"""Akhtar Furniture (akhtar.com.bd): furniture, priced "From BDT 28,000" (the lowest variant, which is also the JSON-LD price)."""
from sitemap_shop import SitemapShop

feed = SitemapShop("akhtar", "https://akhtar.com.bd", ["https://akhtar.com.bd/sitemap.xml"], category="home")
product_urls, parse = feed.product_urls, feed.parse
