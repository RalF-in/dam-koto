"""Ultra Technology (ultratech.com.bd): computers and components. Product sitemap; JSON-LD price."""
from sitemap_shop import SitemapShop

feed = SitemapShop("ultratech", "https://www.ultratech.com.bd", ["https://www.ultratech.com.bd/sitemaps/product-sitemap.xml"], category="electronics")
product_urls, parse = feed.product_urls, feed.parse
