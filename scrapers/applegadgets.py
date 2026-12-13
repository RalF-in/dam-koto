"""Apple Gadgets (applegadgetsbd.com): phones, laptops and gadgets. Product sitemap; JSON-LD price; a sale shows '৳ 8,600 ( Cash Price ) ৳ 399 OFF ৳ 8,999'."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("applegadgets", "https://www.applegadgetsbd.com", ["https://www.applegadgetsbd.com/product/sitemap.xml"], category="electronics",
                   regular=regular_after(r"([\d,]+) \( Cash Price \) ৳ [\d,]+ OFF ৳ ([\d,]+)"))
product_urls, parse = feed.product_urls, feed.parse
