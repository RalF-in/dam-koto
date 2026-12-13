import sys, re
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
r = requests.get("https://www.startech.com.bd/laptop-notebook/laptop?limit=90&page=2", headers=H, timeout=30)
t = r.text
i = t.find('class="p-item"')
print("ST card:", re.sub(r"\s+", " ", t[i-30:i+1800]))
print("ST count cards:", t.count('class="p-item"'), re.findall(r"Showing[^<]{0,100}", t)[:2])
print("ST nav:", re.findall(r'href="(https://www.startech.com.bd/[a-z0-9-]+(?:/[a-z0-9-]+)?)"[^>]*>\s*<[^>]*>\s*[A-Z][A-Za-z &]+', t)[:0])
r = requests.get("https://www.startech.com.bd/", headers=H, timeout=30)
print("ST home cats:", sorted(set(re.findall(r'href="https://www\.startech\.com\.bd/([a-z0-9-]+(?:/[a-z0-9-]+)?)"', r.text)))[:120])
