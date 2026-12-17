"""Generic shop read from its XML sitemaps and the schema.org Product JSON-LD on each product page.
A shop module is a few lines:
    feed = SitemapShop("slug", "https://example.com", ["https://example.com/sitemap.xml"], category="electronics")
    product_urls, parse = feed.product_urls, feed.parse
JSON-LD carries the price the shop is selling at today. The list price (for a strike-through) is optional:
pass regular=lambda page_text, price -> int | None for shops that show one in a way we have verified."""
import html, re
from common import fetch, sitemap_locs, to_taka, excerpt, new_record, jsonld_blocks, find_type


def _offer(prod):
    o = prod.get("offers")
    if isinstance(o, list):
        o = next((x for x in o if isinstance(x, dict)), None)
    return o if isinstance(o, dict) else {}


def _price(o):
    for k in ("price", "lowPrice"):
        v = to_taka(o.get(k))
        if v:
            return v
    spec = o.get("priceSpecification")
    if isinstance(spec, list):
        spec = spec[0] if spec else None
    return to_taka((spec or {}).get("price")) if isinstance(spec, dict) else None


def _name(x):
    if isinstance(x, dict):
        x = x.get("name")
    return html.unescape(x).strip() if isinstance(x, str) and x.strip() else None


class SitemapShop:
    def __init__(self, slug, base, sitemaps, category="electronics", child=None, keep=None, brand=None, regular=None):
        """sitemaps: sitemap URLs; an index is expanded into its children whose URL matches `child` (regex).
        keep: regex a product URL must match. brand: optional function(title) -> brand when JSON-LD has none."""
        self.slug, self.base, self.sitemaps, self.category = slug, base.rstrip("/"), sitemaps, category
        self.child, self.keep, self.brand, self.regular = re.compile(child) if child else None, re.compile(keep) if keep else None, brand, regular

    def product_urls(self, limit=None):
        urls, seen = [], set()
        queue = list(self.sitemaps)
        while queue:
            locs = sitemap_locs(fetch(queue.pop(0)))
            for u in locs:
                if u.endswith(".xml") or "sitemap" in u.rsplit("/", 1)[-1] and "xml" in u:
                    if not self.child or self.child.search(u):
                        queue.append(u)
                elif u not in seen and (not self.keep or self.keep.search(u)):
                    seen.add(u)
                    urls.append(u)
            if limit and len(urls) >= limit:
                break
        return urls[:limit] if limit else urls

    @staticmethod
    def _open_graph(page):
        """Fallback for shops with no JSON-LD: product title, image and price from og:/product: meta tags."""
        meta = {}
        for m in re.finditer(r'<meta\s+[^>]*?(?:property|name)="([^"]+)"[^>]*?content="([^"]*)"', page):
            meta.setdefault(m.group(1), html.unescape(html.unescape(m.group(2))))
        price = meta.get("product:price:amount") or meta.get("og:price:amount")
        if not meta.get("og:title") or not to_taka(price):
            return None
        return {"name": meta["og:title"], "image": meta.get("og:image"), "description": meta.get("og:description"), "brand": meta.get("product:brand"),
                "offers": {"price": price,
                           "priceCurrency": meta.get("product:price:currency") or meta.get("og:price:currency") or "",
                           "availability": meta.get("product:availability") or meta.get("og:availability") or ""}}

    def parse(self, url, page):
        blocks = jsonld_blocks(page)
        prod = find_type(blocks, "Product")
        if not prod:
            prod = self._open_graph(page)
        if not prod:
            raise ValueError("no Product JSON-LD")
        o = _offer(prod)
        cur = o.get("priceCurrency")
        if isinstance(cur, str) and cur.strip() and cur.strip().upper() != "BDT":
            raise ValueError(f"non-BDT currency: {cur.strip()}")
        price = _price(o)
        if not price:
            raise ValueError("no price")
        title = _name(prod.get("name"))
        if not title:
            raise ValueError("no title")
        rec = new_record(self.slug, url)
        rec["category"] = self.category
        rec["title"] = title
        rec["sku"] = str(prod.get("sku") or prod.get("mpn") or "") or None
        rec["brand"] = _name(prod.get("brand")) or (self.brand(title) if self.brand else None) or title.split()[0]
        bc = find_type(blocks, "BreadcrumbList")
        crumbs = [_name(c.get("name") or (c.get("item") or {})) for c in (bc or {}).get("itemListElement", []) if isinstance(c, dict)]
        rec["category_path"] = [c for c in crumbs[1:-1] if c]
        img = prod.get("image")
        img = img[0] if isinstance(img, list) and img else img
        rec["image_url"] = (img.get("url") if isinstance(img, dict) else img) or None
        rec["description_excerpt"] = excerpt(html.unescape(prod.get("description") or ""))
        reg = None
        if self.regular:
            text = re.sub(r"\s+", " ", re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", page, flags=re.S))
            reg = self.regular(html.unescape(text), price)
        rec["sale_price"] = price
        rec["regular_price"] = reg if reg and reg > price else price
        av = str(o.get("availability", ""))
        rec["in_stock"] = not re.search(r"OutOfStock|SoldOut|Discontinued", av)
        rec["attributes"] = {}
        rec["raw"] = None
        return rec


def regular_after(pattern, price_group=1, regular_group=2):
    """Build a list-price reader from a regex over the page text. The regex must capture the selling price (which has
    to equal the JSON-LD price, so a related product's numbers are ignored) and the struck-through list price."""
    rx = re.compile(pattern)

    def read(text, price):
        for m in rx.finditer(text):
            if price_group is None or to_taka(m.group(price_group)) == price:
                return to_taka(m.group(regular_group))
        return None
    return read
