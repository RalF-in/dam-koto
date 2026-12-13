"""Khaas Food (khaasfood.com): natural honey, ghee, oils and spices. Product pages are /product/<slug>."""
from sitemap_shop import SitemapShop

feed = SitemapShop("khaas", "https://www.khaasfood.com", ["https://www.khaasfood.com/sitemap.xml"], category="grocery", keep=r"/product/")
product_urls, parse = feed.product_urls, feed.parse
