import re, sys, json, urllib.request
UA = {"User-Agent": "Mozilla/5.0 (compatible; DamKotoBot/0.1)"}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode("utf-8", "replace")
for u in sys.argv[1:]:
    print("=====", u)
    try:
        h = get(u)
    except Exception as e:
        print("ERR", e); continue
    print("len", len(h), "next_data" , "__NEXT_DATA__" in h, "self.__next_f" in h)
    for m in re.finditer(r'(?i)[\\"]{0,2}(discount\w*|sale_?price\w*|special_?price\w*|regular_?price\w*|offer_?price\w*|old_?price\w*|compare\w*price\w*|mrp|selling_?price\w*|price)[\\"]{0,2}\s*[:=]\s*[\\"]{0,2}[\d.]+', h):
        s = max(0, m.start() - 60)
        print("KV:", h[s:m.end() + 40].replace("\n", " ")[:220])
    for m in re.finditer(r'(?:৳|Tk\.?|BDT)\s*[\d,]+', h):
        s = max(0, m.start() - 120)
        print("TK:", re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", h[s:m.end() + 20]))[-160:])
