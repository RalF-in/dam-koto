"""Minister Hi-Tech (ministerbd.com): home appliances and household goods. No JSON-LD; title and price come from the og:/product: meta tags."""
from sitemap_shop import SitemapShop, regular_after

feed = SitemapShop("ministerbd", "https://ministerbd.com", ["https://ministerbd.com/sitemap.xml"], category="electronics", keep=r"\.html$",
                   regular=regular_after(r"Price:\s*BDT\s*([\d,]+)\s*Offer Price:\s*BDT\s*([\d,]+)", 2, 1))
product_urls, parse = feed.product_urls, feed.parse
