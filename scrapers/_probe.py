import sys, re
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
for u in ["https://www.startech.com.bd/laptop-notebook/laptop?limit=90&page=2", "https://www.startech.com.bd/laptop-notebook/laptop?limit=90", "https://www.startech.com.bd/laptop-notebook/laptop", "https://www.startech.com.bd/component"]:
    try:
        r = requests.get(u, headers=H, timeout=30)
        t = r.text; i = t.find("p-item")
        print("ST", r.status_code, u[-50:], len(t), "|", re.sub(r"\s+", " ", t[i-50:i+1400]) if i > 0 else re.sub(r"\s+", " ", t[:200]), flush=True)
        print("ST pager:", re.findall(r"Showing[^<]{0,80}|page=\d+", t)[:6])
    except Exception as e:
        print("ST ERR", u, e)
