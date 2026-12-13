"""Smart Technologies BD (smartbd.com): electronics and appliances on WooCommerce. The public Store API lists every product, no page is fetched."""
from woo_store import WooStore, brand_guess

feed = WooStore("smartbd", "https://smartbd.com", brand_guess, category="electronics")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
