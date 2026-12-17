import os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scrapers"))
import crawl, match, transcom


def test_transcom_keep_filter():
    rx = re.compile(transcom.KEEP)
    keep = [
        "https://transcomdigital.com/hitachi-washing-machine-ltl-09m00-gg-9-kg",
        "https://transcomdigital.com/samsung-85-neo-qled-8k-tizen-os-smart-tv-qa85qn950frser",
        "https://transcomdigital.com/transtec-rice-cooker-prime-purple-trchs-28l",
        "https://transcomdigital.com/sanford-3-in-1-hand-blender-sf6853mhb",
    ]
    drop = [
        "https://transcomdigital.com/page/shipping-delivery",
        "https://transcomdigital.com/campaign/online-offer",
        "https://transcomdigital.com/hitachi/dishwashers",
        "https://transcomdigital.com/tv-price-in-bangladesh",
        "https://transcomdigital.com/pressure-cooker-price-in-bd",
        "https://transcomdigital.com/samsung-tv-exchange-offer-2",
        "https://transcomdigital.com/samsung-electronics-showroom",
        "https://transcomdigital.com/store-locator",
        "https://transcomdigital.com/contact-us",
        "https://transcomdigital.com/track-order",
        "https://transcomdigital.com/hitachi-ac?ref=x",
    ]
    for u in keep:
        assert rx.search(u), f"expected to keep {u}"
    for u in drop:
        assert not rx.search(u), f"expected to drop {u}"


def test_crawl_is_outage():
    assert not crawl.is_outage(todo_count=0, ok=0, db_bad=0, fresh_count=100, db_count=100)
    assert not crawl.is_outage(todo_count=100, ok=50, db_bad=0, fresh_count=0, db_count=0)
    # Transcom / Binary Logic re-run: DB listings are mostly fresh, only non-product tail remains
    assert not crawl.is_outage(todo_count=300, ok=0, db_bad=0, fresh_count=276, db_count=276)
    assert not crawl.is_outage(todo_count=300, ok=0, db_bad=0, fresh_count=138, db_count=276)
    # Parser broken or shop outage when listings are not fresh
    assert crawl.is_outage(todo_count=588, ok=0, db_bad=0, fresh_count=0, db_count=276)
    assert crawl.is_outage(todo_count=300, ok=0, db_bad=0, fresh_count=100, db_count=276)
    # Brand-new shop failing everything
    assert crawl.is_outage(todo_count=50, ok=0, db_bad=0, fresh_count=0, db_count=0)
    # DB write failure even when mostly fresh
    assert crawl.is_outage(todo_count=10, ok=0, db_bad=5, fresh_count=276, db_count=276)


def test_match_compat_and_helpers():
    # Symmetry
    for a, targets in match.COMPAT.items():
        for b in targets:
            assert a in match.COMPAT[b]
    assert "grocery" in match.COMPAT["cosmetics"]
    assert "electronics" not in match.COMPAT["cosmetics"]
    assert "home" in match.COMPAT["electronics"]
    assert match.COMPAT["books"] == {"books"}

    assert match.canon("moisturising lipliner colour") == ["moisturizing", "lip", "liner", "color"]

    assert match.same_size({"size_value": None, "size_unit": None}, {"size_value": 50, "size_unit": "ml"})
    assert not match.same_size({"size_value": 50, "size_unit": "ml"}, {"size_value": 50, "size_unit": "g"})
    assert match.same_size({"size_value": 100, "size_unit": "ml"}, {"size_value": 101, "size_unit": "ml"})
    assert not match.same_size({"size_value": 100, "size_unit": "ml"}, {"size_value": 105, "size_unit": "ml"})


def test_sitemap_shop_rejects_non_bdt_currency():
    import pytest
    from sitemap_shop import SitemapShop
    shop = SitemapShop("testshop", "https://example.com", ["https://example.com/sitemap.xml"])
    inr_page = '<script type="application/ld+json">{"@type":"Product","name":"Saree","offers":{"price":3690,"priceCurrency":"INR"}}</script>'
    with pytest.raises(ValueError, match="non-BDT"):
        shop.parse("https://example.com/p/1", inr_page)
    og_usd = '<meta property="og:title" content="Item" /><meta property="product:price:amount" content="50" /><meta property="product:price:currency" content="USD" />'
    with pytest.raises(ValueError, match="non-BDT"):
        shop.parse("https://example.com/p/2", og_usd)
    bdt_page = '<script type="application/ld+json">{"@type":"Product","name":"Saree","offers":{"price":3690,"priceCurrency":"BDT"}}</script>'
    assert shop.parse("https://example.com/p/3", bdt_page)["sale_price"] == 3690
    no_cur = '<script type="application/ld+json">{"@type":"Product","name":"Saree","offers":{"price":3690}}</script>'
    assert shop.parse("https://example.com/p/4", no_cur)["sale_price"] == 3690


def test_seller_status_defaults():
    import db
    assert db.seller_status_for({"shop": "hatil"}) == "authorized"
    assert db.seller_status_for({"shop": "yellow"}) == "authorized"
    assert db.seller_status_for({"shop": "casio"}) is None
    assert db.seller_status_for({"shop": "shajgoj"}) is None
    assert db.seller_status_for({"shop": "shajgoj", "seller_status": "importer"}) == "importer"


def test_ops_check_health_thresholds_and_alerts():
    import ops_check
    mb = 1024 * 1024
    ok_shops = [{"slug": "shajgoj", "name": "Shajgoj", "total": 1000, "fresh_48h": 950, "last_seen": "2026-12-17 04:00"}]

    # All healthy
    h = ops_check.evaluate_health(120 * mb, ok_shops, crawl_result="success", match_result="success")
    assert h["alerts"] == []
    assert h["warnings"] == []
    assert h["db_mb"] == 120.0

    # Warning at 75%+ DB usage (no critical alert yet)
    h_warn = ops_check.evaluate_health(400 * mb, ok_shops, crawl_result="success", match_result="success")
    assert h_warn["alerts"] == []
    assert len(h_warn["warnings"]) == 1

    # Critical alert at 85%+ DB usage + stale shop + failed crawl
    stale = ok_shops + [{"slug": "transcom", "name": "Transcom", "total": 200, "fresh_48h": 0, "last_seen": "2026-12-14 04:00"}]
    h_bad = ops_check.evaluate_health(450 * mb, stale, crawl_result="failure", match_result="cancelled")
    assert len(h_bad["alerts"]) == 4
    md = ops_check.render_markdown(h_bad, [("price_snapshots", 180.5)], pruned={"pruned_snapshots": 10, "pruned_reports": 2, "cleared_raw": 0})
    assert "ALERT" in md
    assert "Transcom" in md
    assert "price_snapshots" in md
