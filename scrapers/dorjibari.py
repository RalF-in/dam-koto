"""Dorjibari (dorjibari.com.bd): Bangladeshi men's ethnic and casual fashion on Shopify (panjabi, shirts, trousers).
The public /products.json feed lists everything."""
from shopify_feed import ShopifyFeed

feed = ShopifyFeed("dorjibari", "https://dorjibari.com.bd", brand=lambda p: "Dorjibari", category="clothing")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
