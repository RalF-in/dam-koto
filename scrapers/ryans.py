"""Ryans Computers (ryans.com): one of Bangladesh's biggest computer and gadget shops. The product sitemap lists about 46,000
URLs; pages with no price (pre-order, out of stock) are skipped. JSON-LD price is the special price; the page also shows
'Special Price Tk 5,900 ... Regular Price Tk 6,400', which gives the list price."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("ryans", "https://ryans.com", ["https://ryans.com/product-sitemap.xml"], category="electronics",
                   regular=regular_after(r"Special Price\s*Tk\s*([\d,]+)[^R]{0,80}Regular Price\s*Tk\s*([\d,]+)"))
product_urls, parse = feed.product_urls, feed.parse
