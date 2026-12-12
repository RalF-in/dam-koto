"""Rupchorcha (rupchorcha.com): Korean and global beauty, a Shopify store."""
from shopify_feed import ShopifyFeed

feed = ShopifyFeed("rupchorcha", "https://rupchorcha.com")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
