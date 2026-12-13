"""Binary Logic (binarylogic.com.bd): computers, components and servers. The sitemap mixes in category pages; those have no Product JSON-LD and are skipped."""
from sitemap_shop import SitemapShop

feed = SitemapShop("binarylogic", "https://www.binarylogic.com.bd", ["https://www.binarylogic.com.bd/sitemap.xml"], category="electronics")
product_urls, parse = feed.product_urls, feed.parse
