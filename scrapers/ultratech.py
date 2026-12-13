"""Ultra Technology (ultratech.com.bd): computers and components. Product sitemap; JSON-LD price; the page shows '3,600৳ 4,500৳' (selling price, then the struck-through list price)."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("ultratech", "https://www.ultratech.com.bd", ["https://www.ultratech.com.bd/sitemaps/product-sitemap.xml"], category="electronics",
                   regular=regular_after(r"([\d,]+)৳\s*([\d,]+)৳\s*Ex Tax"))
product_urls, parse = feed.product_urls, feed.parse
