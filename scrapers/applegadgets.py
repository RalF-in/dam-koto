"""Apple Gadgets (applegadgetsbd.com): phones, laptops and gadgets. Product sitemap; JSON-LD price."""
from sitemap_shop import SitemapShop

feed = SitemapShop("applegadgets", "https://www.applegadgetsbd.com", ["https://www.applegadgetsbd.com/product/sitemap.xml"], category="electronics")
product_urls, parse = feed.product_urls, feed.parse
