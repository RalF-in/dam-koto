"""Lotto Bangladesh (lottobd.com, the brand's own Shopify store): sports shoes, sandals, apparel and bags. Many items carry a
real compare-at price (sale). The public /products.json feed lists everything."""
from shopify_feed import ShopifyFeed

feed = ShopifyFeed("lottobd", "https://www.lottobd.com", brand=lambda p: "Lotto", category="clothing")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
