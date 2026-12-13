import sys, re
sys.path.insert(0, "scrapers")
import common, requests
H = {"User-Agent": common.UA}
t = requests.get("https://www.startech.com.bd/laptop-notebook/laptop?limit=90&page=2", headers=H, timeout=30).text
for m in list(re.finditer(r'<div class="p-item-price">(.*?)</div>', t, re.S))[:6]:
    print("ST price:", re.sub(r"\s+", " ", m.group(1))[:300])
i = t.find('class="p-item-actions"'); print("ST actions:", re.sub(r"\s+", " ", t[i:i+600]))
h = requests.get("https://www.startech.com.bd/", headers=H, timeout=30).text
j = h.find('class="nav-menu"') if 'class="nav-menu"' in h else h.find("<nav")
print("ST nav html:", re.sub(r"\s+", " ", h[j:j+2500]))
