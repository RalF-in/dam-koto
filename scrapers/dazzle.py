"""Dazzle (dazzle.com.bd): laptops, phones and accessories. Product sitemap; JSON-LD price; a discount shows "Regular Price: 8,990 ৳"."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("dazzle", "https://dazzle.com.bd", ["https://dazzle.com.bd/products/sitemap.xml"], category="electronics",
                   regular=regular_after(r"Regular Price:\s*([\d,]+)\s*৳", None, 1))
product_urls, parse = feed.product_urls, feed.parse
