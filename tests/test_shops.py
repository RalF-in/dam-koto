import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scrapers"))
import pixie, koreanshop, beautybooth


def test_pixie_brand_from_tags():
    tags = ["Makeup", "Maybelline", "Maybelline New York", "Fit Me Foundation"]
    assert pixie.brand_from("Maybelline Fit Me Matte + Poreless Liquid Foundation SPF 22 PA++ – 18ml", tags) == "Maybelline"
    assert pixie.brand_from("Vaseline Sunlit Glow Body Shimmer Gel Oil – 200ml", ["Vaseline", "Body Care"]) == "Vaseline"
    assert pixie.brand_from("Dot & Key Cica Sunscreen SPF 50", ["Sunscreen"]) == "Dot & Key"
    assert pixie.brand_from("Unknown Thing 50ml", ["Body Care"]) == "Unknown"       # falls back to first word


def test_pixie_parse_sale_and_stock():
    p = {"id": 1, "handle": "x", "title": "Maybelline Super Stay Foundation – 30ml", "tags": ["Maybelline"],
         "product_type": "Foundations in Foundations & Concealers", "body_html": "<p>Nice</p>", "images": [{"src": "http://i/1.jpg"}],
         "variants": [{"title": "129", "price": "1850.00", "compare_at_price": "2200.00", "available": False},
                      {"title": "130", "price": "1900.00", "compare_at_price": None, "available": True}]}
    r = pixie.parse("https://pixielabellabangladesh.com/products/x", json.dumps(p))
    assert (r["regular_price"], r["sale_price"], r["in_stock"]) == (1900, 1900, True)   # cheapest in-stock variant
    assert r["brand"] == "Maybelline" and r["category_path"] == ["Foundations & Concealers", "Foundations"]
    p["variants"][0]["available"] = True
    r = pixie.parse("u", json.dumps(p))
    assert (r["regular_price"], r["sale_price"]) == (2200, 1850)


KSB = '''<script type="application/ld+json">{"@type":"Organization","name":"Korean Shop"}</script>
<script type="application/ld+json">{"@context":"https://schema.org/","@type":"Product","name":"The Face Shop Rice Water Bright Cleanser 150ML",
"image":["https://d3l8w3klt7yga2.cloudfront.net/products/1"],"description":"Brighten","sku":"KSB-P0018","brand":{"@type":"Brand","name":"The Faceshop"},
"offers":{"@type":"Offer","priceCurrency":"BDT","price":"1100.00","availability":"https://schema.org/InStock",
"shippingDetails":{"shippingRate":{"value":"80","currency":"BDT"}}},"aggregateRating":{"ratingValue":5,"reviewCount":7},"category":"Cleanser"}</script>'''


def test_koreanshop_parse():
    r = koreanshop.parse("https://koreanshopbd.com/product/x", KSB)
    assert (r["title"], r["sku"], r["brand"], r["sale_price"], r["in_stock"]) == (
        "The Face Shop Rice Water Bright Cleanser 150ML", "KSB-P0018", "The Faceshop", 1100, True)
    assert r["category_path"] == ["Cleanser"] and r["rating"] == 5 and r["attributes"]["shipping_fee"] == 80


def test_shopify_feed_generic():
    from shopify_feed import ShopifyFeed
    f = ShopifyFeed("rupchorcha", "https://rupchorcha.com")
    p = {"id": 5, "handle": "cosrx-snail", "title": "COSRX Snail Mucin Essence 100ml", "vendor": "COSRX", "tags": [],
         "product_type": "Essence", "body_html": "<p>x</p>", "images": [], "variants": [
             {"title": "100ml", "price": "1500.00", "compare_at_price": "1800.00", "available": True}]}
    r = f.parse("https://rupchorcha.com/products/cosrx-snail", json.dumps(p))
    assert r["shop"] == "rupchorcha" and r["brand"] == "COSRX"
    assert (r["regular_price"], r["sale_price"], r["in_stock"]) == (1800, 1500, True)


def test_arogga_parse_item():
    import arogga
    it = {"@type": "Product", "url": "https://www.arogga.com/product/1/x", "name": "Innsaei Cleansing Foam 150ml", "sku": 7,
          "brand": {"name": "Innsaei"}, "category": "Cleansers", "image": "http://i",
          "offers": {"price": 281, "availability": "https://schema.org/InStock"}}
    r = arogga.parse(it["url"], json.dumps(it))
    assert (r["brand"], r["sale_price"], r["in_stock"], r["category_path"]) == ("Innsaei", 281, True, ["Cleansers"])
    html = '<script type="application/ld+json">' + json.dumps({"mainEntity": {"itemListElement": [{"item": it}]}}) + '</script>'
    assert [i["name"] for i in arogga._items(html)] == ["Innsaei Cleansing Foam 150ml"]


def test_shwapno_parse_beauty_and_reject_food():
    import shwapno
    def page(crumb):
        ld = {"@context": "https://schema.org", "@type": "Product", "name": "Shop NIVEA Soft Cream 100ml at Shwapno.com", "sku": "3",
              "image": "http://i", "brand": "", "offers": {"price": 440, "availability": "https://schema.org/InStock"}}
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"name": crumb}, {"name": "Skincare"}]}
        body = json.dumps(ld, separators=(",", ":")) + "," + json.dumps(bc, separators=(",", ":")) + ',"price":{"price":"৳440","priceValue":440,"discountAmountValue":40}'
        return 'self.__next_f.push([1,"' + body.replace('"', '\\"') + '"])'
    r = shwapno.parse("https://www.shwapno.com/x", page("Beauty & Health"))
    assert (r["title"], r["brand"], r["sale_price"], r["regular_price"], r["category_path"]) == ("NIVEA Soft Cream 100ml", "NIVEA", 440, 480, ["Skincare"])
    import pytest
    with pytest.raises(ValueError):
        shwapno.parse("u", page("Grocery"))


BB = r'''<script type="application/ld+json">{"@type":"Product","name":"Wishcare Hair Growth Serum Concentrate 30ml","sku":"1",
"brand":{"@type":"Brand","name":"Wishcare"},"offers":{"@type":"Offer","price":1700,"availability":"https://schema.org/InStock","priceCurrency":"BDT"}}</script>
<script>self.__next_f.push([1,"{\"slug\":\"other-serum\",\"has_discount\":true,\"stroked_price\":1850,\"main_price\":1100,\"discount_end_time\":\"\"},
{\"id\":4579,\"choice_options\":[],\"has_discount\":true,\"stroked_price\":1700,\"main_price\":1200,\"app_price\":null,\"slug\":\"wishcare-hair-growth-serum-concentrate-30ml\"},
{\"slug\":\"next-one\",\"has_discount\":true,\"stroked_price\":999,\"main_price\":10}"])</script>'''


def test_beautybooth_uses_selling_price_not_list_price():
    r = beautybooth.parse("https://beautybooth.com.bd/product/wishcare-hair-growth-serum-concentrate-30ml", BB)
    assert (r["regular_price"], r["sale_price"]) == (1700, 1200)
    # no embedded data: fall back to JSON-LD
    r = beautybooth.parse("https://beautybooth.com.bd/product/missing", BB)
    assert (r["regular_price"], r["sale_price"]) == (1700, 1700)


def test_koreanshop_discount_price():
    html = KSB + r'''<script>self.__next_f.push([1,"{\"result\":{\"slug\":\"x\",\"name\":\"The Face Shop\",\"price\":1100,\"discountPrice\":950,
\"relatedProducts\":[{\"slug\":\"y\",\"price\":2500,\"discountPrice\":2300}]}}"])</script>'''
    r = koreanshop.parse("https://koreanshopbd.com/product/x", html)
    assert (r["regular_price"], r["sale_price"]) == (1100, 950)
    r = koreanshop.parse("https://koreanshopbd.com/product/y", html)
    assert (r["regular_price"], r["sale_price"]) == (2500, 2300)


def test_shwapno_discount_with_old_price_first():
    import shwapno
    ld = {"@context": "https://schema.org", "@type": "Product", "name": "Shop Parachute Shampoo 340ml at Shwapno.com", "sku": "9",
          "brand": "Parachute", "offers": {"price": 265, "availability": "https://schema.org/InStock"}}
    bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"name": "Beauty & Health"}, {"name": "Hair"}]}
    body = (json.dumps(ld, separators=(",", ":")) + "," + json.dumps(bc, separators=(",", ":"))
            + ',"price":{"oldPrice":"৳265","oldPriceValue":265,"price":"৳240","priceValue":240,"discountAmountValue":25,"unitPriceValue":0}')
    r = shwapno.parse("https://www.shwapno.com/x", 'self.__next_f.push([1,"' + body.replace('"', '\\"') + '"])')
    assert (r["regular_price"], r["sale_price"]) == (265, 240)


def _sj(has_sale, ld_price):
    import shajgoj
    p = {"name": "David Beckham Respect EDT", "slug": "x", "price": 4800, "sale_price": 2959, "has_sale": has_sale, "has_flash_sale": False}
    nd = {"props": {"pageProps": {"product": p}}}
    ld = {"@type": "Product", "name": "x", "offers": {"price": ld_price}} if ld_price else {"@type": "Product", "name": "x"}
    html = ('<script id="__NEXT_DATA__" type="application/json">' + json.dumps(nd) + '</script>'
            '<script type="application/ld+json">' + json.dumps(ld) + '</script>')
    return shajgoj.parse("https://shop.shajgoj.com/product/x", html)


def test_shajgoj_ignores_expired_sale():
    assert (lambda r: (r["regular_price"], r["sale_price"]))(_sj(False, None)) == (4800, 4800)
    assert (lambda r: (r["regular_price"], r["sale_price"]))(_sj(False, "4800.00")) == (4800, 4800)
    assert (lambda r: (r["regular_price"], r["sale_price"]))(_sj(True, "2959.00")) == (4800, 2959)
    assert (lambda r: (r["regular_price"], r["sale_price"]))(_sj(True, None)) == (4800, 2959)
