"""Nymi Store (nymistore.com): sarees and fabrics on Shopify. The public /products.json feed lists everything."""
from shopify_feed import ShopifyFeed

feed = ShopifyFeed("nymistore", "https://www.nymistore.com", brand=lambda p: "Nymi", category="clothing")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
