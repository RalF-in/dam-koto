"""Hatil (hatil.com): Bangladesh's biggest furniture brand. The sitemap lists about 2,400 pages (products, blog, showrooms); only pages with Product JSON-LD are kept."""
from sitemap_shop import SitemapShop

feed = SitemapShop("hatil", "https://hatil.com", ["https://hatil-image.s3.ap-southeast-1.amazonaws.com/xml_files/sitemap-bd.xml"], category="home", keep=r"^https://hatil\.com/(?!blog|showrooms|bn|en/|about|contact|careers|news|furniture-range)[a-z0-9-]+/[a-z0-9-]+$", brand=lambda t: "Hatil")
product_urls, parse = feed.product_urls, feed.parse
