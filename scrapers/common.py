"""Shared helpers: polite fetching, record shape, price normalisation."""
import json, re, time
import requests

UA = "DuperMartBot/0.1 (price comparison; contact via github.com/RalF-in/duper-mart)"
DELAY = 2.0
_s = requests.Session()
_s.headers["User-Agent"] = UA


def fetch(url, tries=3):
    """Polite GET with a delay and up to 3 tries (waits 5s, then 15s, after a timeout or server error)."""
    for attempt in range(tries):
        time.sleep(DELAY)
        try:
            r = _s.get(url, timeout=30)
            if r.status_code >= 500 and attempt < tries - 1:
                time.sleep(5 * 3 ** attempt)
                continue
            r.raise_for_status()
            return r.text
        except (requests.Timeout, requests.ConnectionError):
            if attempt == tries - 1:
                raise
            time.sleep(5 * 3 ** attempt)


def sitemap_locs(xml):
    return re.findall(r"<loc>([^<]+)</loc>", xml)


def to_taka(v):
    """Integer taka from 1650, '1,650', '1650.00', or None."""
    if v is None or v == "":
        return None
    try:
        return int(round(float(str(v).replace(",", "").replace("৳", "").strip())))
    except ValueError:
        return None


def excerpt(text, n=300):
    if not text:
        return None
    t = re.sub(r"<[^>]+>|&nbsp;|\s+", " ", text).strip()
    return t[: n - 1] + "…" if len(t) > n else t


def jsonld_blocks(html):
    out = []
    for b in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.S):
        try:
            out.append(json.loads(b))
        except json.JSONDecodeError:
            pass
    return out


def find_type(blocks, typ):
    for b in blocks:
        for item in (b if isinstance(b, list) else [b]):
            if isinstance(item, dict) and item.get("@type") == typ:
                return item
            for g in (item.get("@graph", []) if isinstance(item, dict) else []):
                if isinstance(g, dict) and g.get("@type") == typ:
                    return g
    return None


def new_record(shop, url):
    return {"shop": shop, "url": url, "sku": None, "barcode": None, "title": None, "brand": None,
            "category_path": [], "image_url": None, "description_excerpt": None,
            "regular_price": None, "sale_price": None, "in_stock": None, "rating": None,
            "attributes": {}, "raw": None}
