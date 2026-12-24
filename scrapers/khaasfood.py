"""Khaas Food (khaasfood.com): Bangladeshi organic & pure grocery brand via sitemap + Next.js product payload."""
import html, re
from common import fetch, sitemap_locs, to_taka, new_record

BASE = "https://www.khaasfood.com"
SITEMAP = f"{BASE}/sitemap.xml"


def product_urls(limit=None):
    urls = [u for u in sitemap_locs(fetch(SITEMAP)) if "/product/" in u]
    urls = list(dict.fromkeys(urls))
    return urls[:limit] if limit else urls


def _meta(page, prop):
    m = re.search(rf'<meta[^>]+property="{re.escape(prop)}"[^>]+content="([^"]+)"', page, re.I)
    return html.unescape(m.group(1)).strip() if m else None


def _num_field(page, key):
    m = re.search(rf'\\?"{key}\\?"\s*:\s*(\d+(?:\.\d+)?)', page)
    return to_taka(m.group(1)) if m else None


def parse(url, page):
    title = _meta(page, "og:title")
    if not title:
        m = re.search(r'\\?"@type\\?"\s*:\s*\\?"Product\\?".*?\\?"name\\?"\s*:\s*\\?"([^"\\]+)', page, re.S)
        title = html.unescape(m.group(1)).strip() if m else None
    if not title:
        raise ValueError("no title")

    sale = _num_field(page, "salePrice") or _num_field(page, "price")
    reg = _num_field(page, "regularPrice")
    price = sale or reg
    if not price:
        raise ValueError("no price")

    rec = new_record("khaasfood", url)
    rec["title"] = re.sub(r"\s+", " ", title).strip()
    rec["sku"] = url.rstrip("/").rsplit("/", 1)[-1]
    rec["brand"] = "Khaas Food"
    rec["category"] = "grocery"
    rec["image_url"] = _meta(page, "og:image")
    rec["regular_price"] = reg if reg and reg > price else price
    rec["sale_price"] = price
    m_oos = re.search(r'\\?"isStockOut\\?"\s*:\s*(true|false)', page)
    rec["in_stock"] = (m_oos.group(1) == "false") if m_oos else True
    return rec
