"""Japan Timepiece, the Casio retailer at casio.com.bd: watches. JSON-LD price; the page shows "৳ 5,190 ৳ 5,490 ● In stock" (selling price, then list price)."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("casio", "https://casio.com.bd", ["https://casio.com.bd/sitemap.xml"], category="clothing",
                   regular=regular_after(r"৳\s?([\d,]+)\s*৳\s?([\d,]+)\s*●"))
product_urls, parse = feed.product_urls, feed.parse
