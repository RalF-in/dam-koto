"""Transcom Digital (transcomdigital.com): home appliances (Samsung, Hitachi and others). JSON-LD price.
The sitemap mixes products with offer, campaign, brand landing and info pages. Products live at a single path
segment (/hitachi-washing-machine-ltl-09m00-gg-9-kg), so multi-segment paths (/page/..., /campaign/...) and
obvious landing pages (...-price-in-bangladesh, ...-offer) are skipped. Brand pages that slip through fail to parse
as "no Product JSON-LD", which the crawler does not count as an outage."""
from sitemap_shop import SitemapShop

KEEP = r"^https://transcomdigital\.com/(?![^/]*(?:price-in-b|offer|campaign|showroom))(?!(?:store-locator|contact-us|track-order)$)[^/?#]+$"
feed = SitemapShop("transcom", "https://transcomdigital.com", ["https://transcomdigital.com/sitemap.xml"], category="electronics", keep=KEEP)
product_urls, parse = feed.product_urls, feed.parse
