"""M1 step 1: measure how many products two cosmetics shops share, using sitemap slugs only.
No product pages are fetched, so this is cheap. Slugs carry brand, name and size."""
import json, re, time
import requests
from rapidfuzz import fuzz, process

UA = "DuperMartSpike/0.1 (price comparison research; contact via github.com/RalF-in/duper-mart)"
s = requests.Session(); s.headers["User-Agent"] = UA


def get(u):
    time.sleep(1.5)
    return s.get(u, timeout=30).text


def locs(xml):
    return re.findall(r"<loc>([^<]+)</loc>", xml)


def shajgoj():
    out = []
    for u in locs(get("https://shop.shajgoj.com/sitemap.xml")):
        if "sitemap-products" in u:
            out += [x for x in locs(get(u)) if "/product/" in x]
    return out


def beautybooth():
    return [x for x in locs(get("https://beautybooth.com.bd/sitemap/products.xml")) if "/product/" in x]


def norm(url):
    slug = url.rstrip("/").split("/")[-1]
    slug = re.sub(r"\b(buy|get|free|original|authentic|official|price|bd|bangladesh|in|best)\b", " ", slug.replace("-", " "))
    return re.sub(r"\s+", " ", slug).strip()


if __name__ == "__main__":
    a, b = shajgoj(), beautybooth()
    print("COUNTS", json.dumps({"shajgoj": len(a), "beautybooth": len(b)}))
    na, nb = [norm(u) for u in a], [norm(u) for u in b]
    hits = {90: 0, 80: 0, 70: 0}
    samples = []
    for i, n in enumerate(nb):
        m = process.extractOne(n, na, scorer=fuzz.token_sort_ratio)
        if not m:
            continue
        for t in hits:
            if m[1] >= t:
                hits[t] += 1
        if m[1] >= 80 and len(samples) < 40 and i % 7 == 0:
            samples.append([n, m[0], round(m[1])])
    print("OVERLAP", json.dumps({"beautybooth_items_with_shajgoj_match_at_threshold": hits, "of": len(nb)}))
    for x in samples:
        print("SAMPLE", json.dumps(x, ensure_ascii=False))
