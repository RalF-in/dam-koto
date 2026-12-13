"""Techland BD (techlandbd.com): computers, gadgets and appliances. Product sitemaps; JSON-LD price; the list price comes from the page's 'Save ৳N on this offer' line."""
from sitemap_shop import SitemapShop, save_on_offer

feed = SitemapShop("techland", "https://www.techlandbd.com", ["https://www.techlandbd.com/sitemap.xml"], category="electronics", regular=save_on_offer)
product_urls, parse = feed.product_urls, feed.parse
