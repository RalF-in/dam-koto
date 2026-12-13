"""Star Tech (startech.com.bd): Bangladesh's biggest computer and gadget shop. Its sitemap mixes 28k category and product URLs,
so instead we read the category listing pages (90 products a page, robots.txt allows ?limit and ?page): every product card
carries its URL, name, picture and cash price. Top-level categories come from the main menu."""
import json, re, html
from common import fetch, to_taka, new_record

BASE = "https://www.startech.com.bd"
SKIP = re.compile(r"/(account|affiliate|offers?|campaign|blog|about|contact|terms|privacy|track|compare|wishlist|cart|checkout|sitemap|service|support|brand|emi|pc-builder|bundle)\b|12-12|-deal|/deals?\b", re.I)


def top_categories(home):
    """Menu links at the first level of the main navigation."""
    nav = home[home.find('id="main-nav"'):]
    nav = nav[: nav.find("</nav>")]
    depth, out = 0, []
    for m in re.finditer(r'<ul\b|</ul>|<a class="nav-link" href="([^"]+)"', nav):
        if m.group(0).startswith("<ul"):
            depth += 1
        elif m.group(0) == "</ul>":
            depth -= 1
        elif depth == 1 and m.group(1).startswith(BASE) and not SKIP.search(m.group(1)):
            out.append(m.group(1))
    return list(dict.fromkeys(out))


def cards(page):
    """(url, name, image, price, old, in_stock) for each product card on a listing page."""
    out = []
    for blk in page.split('<div class="p-item" itemprop="itemListElement"')[1:]:
        url = re.search(r'itemprop="url" content="([^"]+)"', blk)
        name = re.search(r'itemprop="name" content="([^"]+)"', blk)
        if not url or not name:
            continue
        img = re.search(r'itemprop="image" src="([^"]+)"', blk)
        pr = re.search(r'<div class="p-item-price">(.*?)</div>', blk, re.S)
        nums = [to_taka(x) for x in re.findall(r"([\d,]+)\s*৳", pr.group(1))] if pr else []
        if not nums or not nums[0]:
            continue                                   # "Up Coming", "Call for price" and the like
        new = re.search(r'price-new">\s*([\d,]+)', pr.group(1))
        old = re.search(r'price-old">\s*([\d,]+)', pr.group(1))
        out.append((url.group(1), html.unescape(name.group(1)), img.group(1) if img else None,
                    to_taka(new.group(1)) if new else nums[0], to_taka(old.group(1)) if old else None,
                    not re.search(r"Out Of Stock|Up Coming", blk, re.I)))
    return out


cache = {}


def product_urls(limit=None):
    for cat in top_categories(fetch(BASE + "/")):
        slug, page, pages = cat.rsplit("/", 1)[-1], 1, 1
        while page <= pages:
            text = fetch(f"{cat}?limit=90&page={page}")
            m = re.search(r"\((\d+) Pages?\)", text)
            pages = int(m.group(1)) if m else 1
            for url, name, img, price, old, stock in cards(text):
                cache.setdefault(url, json.dumps({"name": name, "img": img, "price": price, "old": old, "stock": stock, "cat": slug}))
            page += 1
        if limit and len(cache) >= limit:
            break
    urls = list(cache)
    return urls[:limit] if limit else urls


def load(url):
    return cache[url]


def parse(url, text):
    p = json.loads(text)
    rec = new_record("startech", url)
    rec["category"] = "electronics"
    rec["title"] = p["name"].strip()
    rec["sku"] = url.rsplit("/", 1)[-1]
    rec["brand"] = rec["title"].split()[0]
    rec["category_path"] = [p["cat"].replace("-", " ")]
    rec["image_url"] = p["img"]
    rec["sale_price"] = p["price"]
    # The card's struck-through number is Star Tech's card/online price, not a list price (the page's "Regular Price" is
    # higher still and only on the product page), so no sale is claimed: the cash price is simply the price.
    rec["regular_price"] = p["price"]
    rec["in_stock"] = bool(p["stock"])
    rec["attributes"] = {}
    rec["raw"] = None
    return rec
