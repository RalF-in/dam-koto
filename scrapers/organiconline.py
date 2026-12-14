"""Organic Online BD (organiconline.com.bd): organic groceries, spices, honey, meat and herbal powders on WooCommerce (Store API)."""
from woo_store import WooStore, brand_guess

feed = WooStore("organiconline", "https://organiconline.com.bd", brand_guess, category="grocery")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
