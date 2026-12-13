"""Techland BD (techlandbd.com): computers, gadgets and appliances. Product sitemaps; JSON-LD price; the page shows
'Discount Price ৳3,650 ৳3,750' (selling price, then the list price)."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("techland", "https://www.techlandbd.com", ["https://www.techlandbd.com/sitemap.xml"], category="electronics",
                   regular=regular_after(r"Discount Price ৳\s*([\d,]+)\s*৳\s*([\d,]+)"))
product_urls, parse = feed.product_urls, feed.parse
