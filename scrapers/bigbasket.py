"""Big Basket BD (bigbasket.com.bd): groceries, household and home decor on WooCommerce. The public Store API lists every product, no page is fetched."""
from woo_store import WooStore, brand_guess

feed = WooStore("bigbasket", "https://bigbasket.com.bd", brand_guess, category="grocery")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
