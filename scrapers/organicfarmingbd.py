"""Organic Farming BD (organicfarmingbd.com): seasonal fruit, rice, nuts, oil, honey and ghee on WooCommerce (Store API).
The store lists a payment-gateway test product and a few "Test" copies; they are dropped."""
import re
from woo_store import WooStore, brand_guess


class Farm(WooStore):
    def parse(self, url, text):
        rec = super().parse(url, text)
        if re.search(r"\btest\b", rec["title"], re.I):
            raise ValueError("test product")
        return rec


feed = Farm("organicfarmingbd", "https://organicfarmingbd.com", brand_guess, category="grocery")
product_urls, load, parse = feed.product_urls, feed.load, feed.parse
