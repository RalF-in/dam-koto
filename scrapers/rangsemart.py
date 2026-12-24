"""Rangs eMart (rangsemart.com.bd): home appliances, TVs, ACs, and electronics via sitemap + product page HTML."""
import html, re
from common import fetch, sitemap_locs, to_taka, new_record

BASE = "https://rangsemart.com.bd"
SITEMAP = f"{BASE}/sitemap.xml"


def product_urls(limit=None):
    urls = [u for u in sitemap_locs(fetch(SITEMAP)) if "/product-detail/" in u]
    urls = list(dict.fromkeys(urls))
    return urls[:limit] if limit else urls


def _meta(page, prop):
    m = re.search(rf'<meta[^>]+property="{re.escape(prop)}"[^>]+content="([^"]+)"', page, re.I)
    return html.unescape(m.group(1)).strip() if m else None


def parse(url, page):
    title = _meta(page, "og:title")
    if not title:
        m = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S | re.I)
        title = html.unescape(re.sub(r"<[^>]+>", " ", m.group(1))).strip() if m else None
    if not title:
        raise ValueError("no title")

    # Current selling price inside class="price" ... ৳8,500
    m_sale = re.search(r'class="price"[^>]*>(.*?)</div>', page, re.S | re.I)
    m_reg = re.search(r'class="regular_price"[^>]*>(.*?)</div>', page, re.S | re.I)
    sale_txt = re.search(r"৳\s*([\d,]+)", m_sale.group(1)) if m_sale else None
    reg_txt = re.search(r"৳\s*([\d,]+)", m_reg.group(1)) if m_reg else None

    sale = to_taka(sale_txt.group(1)) if sale_txt else None
    reg = to_taka(reg_txt.group(1)) if reg_txt else None
    price = sale or reg
    if not price:
        raise ValueError("no price")

    rec = new_record("rangsemart", url)
    rec["title"] = re.sub(r"\s+", " ", title).strip()
    rec["sku"] = url.rstrip("/").rsplit("/", 1)[-1]
    words = re.sub(r"[^\w &.'-]", " ", rec["title"]).split()
    rec["brand"] = words[0] if words else None
    rec["category"] = "electronics"
    rec["image_url"] = _meta(page, "og:image")
    rec["regular_price"] = reg if reg and reg > price else price
    rec["sale_price"] = price
    rec["in_stock"] = bool(re.search(r"Add to Cart|Buy Now", page, re.I)) and not bool(
        re.search(r"Out of Stock|Stock Out", page[:40000], re.I)
    )
    return rec
