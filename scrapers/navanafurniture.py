"""Navana Furniture (navanafurniture.com): Bangladeshi furniture brand via WooCommerce Store API."""
from woo_store import WooStore

feed = WooStore("navanafurniture", "https://www.navanafurniture.com", "Navana Furniture", category="home")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
