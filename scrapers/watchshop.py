"""Watch Shop BD (watchshop.com.bd): Casio, G-Shock and other watches on WooCommerce. The public Store API lists every product."""
from woo_store import WooStore, brand_guess

feed = WooStore("watchshop", "https://watchshop.com.bd", brand_guess, category="clothing")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
