"""Diamu (diamu.com.bd): gadgets, phones and accessories on WooCommerce. The public Store API lists every product, no page is fetched."""
from woo_store import WooStore, brand_guess

feed = WooStore("diamu", "https://diamu.com.bd", brand_guess, category="electronics")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
