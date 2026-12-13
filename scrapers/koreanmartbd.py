"""Korean Mart BD (koreanmartbd.com): Korean skincare and beauty. Flat product sitemap (about 3,000); JSON-LD price; the page shows "৳1,009 ৳1,300 In stock" (selling price, then list price)."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("koreanmartbd", "https://koreanmartbd.com", ["https://koreanmartbd.com/sitemap.xml"], category="cosmetics",
                   regular=regular_after(r"৳\s?([\d,]+)\s*৳\s?([\d,]+)\s*(?:In stock|Out of stock)"))
product_urls, parse = feed.product_urls, feed.parse
