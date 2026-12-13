import sys, re, random, time, html
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
def get(u):
    try: return requests.get(u, headers=H, timeout=30)
    except Exception as e: return None
r = get("https://www.startech.com.bd/robots.txt"); print("STARTECH robots:", r.status_code if r else None, (r.text[:1800].replace("\n", " | ") if r else ""))
r = get("https://www.startech.com.bd/laptop/laptop?limit=90&page=2")
if r:
    t = r.text
    print("STARTECH list status", r.status_code, len(t))
    i = t.find("p-item")
    print("STARTECH card:", re.sub(r"\s+", " ", t[i-100:i+1800]))
    print("STARTECH pages:", re.findall(r"Showing[^<]{0,80}", t)[:2])
r = get("https://www.startech.com.bd/sitemap.xml")
L = common.sitemap_locs(r.text) if r else []
print("STARTECH sitemap", len(L), [u for u in L if u.count("/") == 3][:5], sum(1 for u in L if u.count("/") == 3))
for u in ("https://www.pickaboo.com/products/shimizu-sm-1743-electric-kettle-white", "https://www.pickaboo.com/robots.txt"):
    r = get(u); print("PICKABOO", u[-40:], r.status_code if r else None, (r.headers.get("content-type"), r.text[:300].replace("\n", " ")) if r else "")
