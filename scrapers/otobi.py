"""Otobi (otobi.com): Bangladeshi furniture brand on WooCommerce. The public Store API lists every product, no page is fetched."""
from woo_store import WooStore, brand_guess

feed = WooStore("otobi", "https://otobi.com", lambda p: "Otobi", category="home")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
