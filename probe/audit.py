import re, sys, html as H
sys.path.insert(0, "scrapers")
from common import fetch
URLS = """https://www.arogga.com/product/74685/madagascar-centella-hyalu-cica-first-ampoule-100ml 1680/1680
https://www.arogga.com/product/54575/neo-hair-lotion-120ml 2067/2067
https://www.arogga.com/product/49536/beauty-of-joseon-glow-serum-propolis-niacinamide-30ml 1499/1499
https://pixielabellabangladesh.com/products/lion-pair-medicated-acne-care-cream-14g 1500/1350
https://pixielabellabangladesh.com/products/dot-key-watermelon-sunscreen-80g 1050/1050
https://rupchorcha.com/products/l-a-girl-sheer-tint-lip-balm-2g-sheer-rose-glc603 900/649
https://rupchorcha.com/products/oyumea-beauty-makeup-tools 149/149
https://shop.shajgoj.com/product/david-beckham-respect-for-men-edt 4800/2959
https://shop.shajgoj.com/product/skinfood-vege-garden-cleansing-foam-wild-berry-2 900/900
https://shop.shajgoj.com/product/elizabeth-arden-5th-avenue-night-edp 3500/None
https://www.shwapno.com/fogg-bakhoor-m-roll-on-perfume-10-ml-ae 180/180
https://www.shwapno.com/ombre-i-found-y-perfume-body-mist-120ml 450/450
https://www.shwapno.com/colour-me-abstract-art-man-perfume-100-ml 2320/2320"""
for line in URLS.splitlines():
    u, ours = line.split()
    print("=====", ours, u)
    try:
        h = fetch(u)
    except Exception as e:
        print("ERR", e); continue
    f = h.replace('\\"', '"')
    for k in re.finditer(r'"(mrp|regular_price|sale_price|discount\w*|priceValue|compare_at_price|price|b_price|d_price|p_price|unit_price|selling_price|discountedPrice|offerPrice)"\s*:\s*"?([\d.]+)', f):
        pass
    keys = re.findall(r'"(mrp\w*|regular_price|sale_price|discount\w*|priceValue|compare_at_price|selling_price|p_\w*price|d_price|b_price|\w*[Pp]rice\w*)"\s*:\s*"?([\d.]+)', f)
    seen = []
    for k in keys:
        if k not in seen: seen.append(k)
    print("KEYS", seen[:14])
    t = H.unescape(re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S))
    t = re.sub(r"<[^>]+>", " ", t); t = re.sub(r"\s+", " ", t)
    amts = re.findall(r"(?:৳|Tk\.?|BDT)\s*[\d,]+(?:\.\d+)?", t)
    print("TEXT", amts[:10])
