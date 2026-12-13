"""Transcom Digital (transcomdigital.com): home appliances (Samsung, Hitachi and others). JSON-LD price."""
from sitemap_shop import SitemapShop

feed = SitemapShop("transcom", "https://transcomdigital.com", ["https://transcomdigital.com/sitemap.xml"], category="electronics")
product_urls, parse = feed.product_urls, feed.parse
