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


def test_ops_check_should_run_compaction():
    from datetime import datetime, timezone
    import ops_check

    # Explicit --compact always runs
    assert ops_check.should_run_compaction(True, False, 10.0) == (True, "requested")

    # Saturday 23:30 UTC == Sunday 05:30 Dhaka -> weekly compaction runs
    sun_dhaka = datetime(2026, 12, 19, 23, 30, tzinfo=timezone.utc)
    run, reason = ops_check.should_run_compaction(False, True, 40.0, now_utc=sun_dhaka)
    assert run is True
    assert "Sunday" in reason

    # Sunday 22:30 UTC == Monday 04:30 Dhaka -> skipped when below warning threshold
    mon_dhaka = datetime(2026, 12, 20, 22, 30, tzinfo=timezone.utc)
    assert ops_check.should_run_compaction(False, True, 50.0, now_utc=mon_dhaka) == (False, None)

    # Tuesday Dhaka, >= 75% DB usage -> threshold trigger
    tue_dhaka = datetime(2026, 12, 22, 4, 0, tzinfo=timezone.utc)
    run, reason = ops_check.should_run_compaction(False, True, 76.0, now_utc=tue_dhaka)
    assert run is True
    assert "76.0%" in reason

    # Neither flag set
    assert ops_check.should_run_compaction(False, False, 90.0, now_utc=sun_dhaka) == (False, None)


def test_ops_check_plan_table_compaction():
    import ops_check

    # Healthy table: ~10 MB live heap inside 10.5 MB heap
    healthy = {
        "name": "listings",
        "heap_mb": 10.5,
        "index_mb": 4.0,
        "total_mb": 14.5,
        "est_rows": 20000,
        "avg_row_width": 410,
        "fillfactor": 85,
    }
    assert ops_check.plan_table_compaction(200.0, healthy) == ("skip", "healthy")

    # Bloated heap with headroom -> vacuum_full
    bloated = {
        "name": "listings",
        "heap_mb": 80.0,
        "index_mb": 20.0,
        "total_mb": 100.0,
        "est_rows": 20000,
        "avg_row_width": 410,
        "fillfactor": 85,
    }
    assert ops_check.plan_table_compaction(200.0, bloated) == ("vacuum_full", "heap bloat")

    # Heavily pruned table with headroom -> vacuum_full
    assert ops_check.plan_table_compaction(200.0, healthy, deleted_rows=600) == ("vacuum_full", "heavy prune")

    # Tight headroom where full copy would exceed 480 MB -> reindex_concurrently fallback
    large_bloated = {
        "name": "listings",
        "heap_mb": 120.0,
        "index_mb": 40.0,
        "total_mb": 160.0,
        "est_rows": 50000,
        "avg_row_width": 500,
        "fillfactor": 85,
    }
    assert ops_check.plan_table_compaction(420.0, large_bloated) == ("reindex_concurrently", "low headroom fallback")

    # Extremely tight headroom -> skip
    assert ops_check.plan_table_compaction(475.0, large_bloated) == ("skip", "insufficient headroom")

    # Empty table with leftover heap >= 2 MB -> vacuum_full
    empty_leftover = {
        "name": "reports",
        "heap_mb": 3.0,
        "index_mb": 0.5,
        "total_mb": 3.5,
        "est_rows": 0,
        "avg_row_width": 64,
        "fillfactor": 100,
    }
    assert ops_check.plan_table_compaction(100.0, empty_leftover) == ("vacuum_full", "heap bloat")

    # Index bloat without heap bloat -> reindex_concurrently
    idx_bloated = {
        "name": "match_candidates",
        "heap_mb": 5.0,
        "index_mb": 8.0,
        "total_mb": 13.0,
        "est_rows": 20000,
        "avg_row_width": 200,
        "fillfactor": 100,
    }
    assert ops_check.plan_table_compaction(200.0, idx_bloated) == ("reindex_concurrently", "index bloat")

    # force=True skips tiny tables (< 2 MB) and compacts >= 2 MB when headroom allows
    tiny = {
        "name": "reports",
        "heap_mb": 0.5,
        "index_mb": 0.5,
        "total_mb": 1.0,
        "est_rows": 100,
        "avg_row_width": 100,
        "fillfactor": 100,
    }
    assert ops_check.plan_table_compaction(100.0, tiny, force=True) == ("skip", "healthy")
    assert ops_check.plan_table_compaction(200.0, healthy, force=True) == ("vacuum_full", "forced")


def test_ops_check_render_markdown_maintenance():
    import ops_check

    mb = 1024 * 1024
    ok_shops = [{"slug": "shajgoj", "name": "Shajgoj", "total": 1000, "fresh_48h": 950, "last_seen": "2026-12-17 04:00"}]
    h = ops_check.evaluate_health(120 * mb, ok_shops, crawl_result="success", match_result="success")
    pruned = {
        "pruned_listings": 15,
        "pruned_products": 4,
        "pruned_candidates": 22,
        "pruned_snapshots": 30,
        "pruned_reports": 2,
        "pruned_alerts": 1,
        "cleared_raw": 0,
    }
    maintenance = {
        "vacuumed": ["listings", "price_snapshots"],
        "compaction": {
            "trigger_reason": "weekly Sunday schedule (Dhaka)",
            "before_db_mb": 140.0,
            "after_db_mb": 120.0,
            "saved_db_mb": 20.0,
            "actions": [
                {"table": "listings", "action": "vacuum_full", "reason": "heap bloat", "before_mb": 90.0, "after_mb": 70.0, "saved_mb": 20.0}
            ],
        },
    }
    md = ops_check.render_markdown(h, [("listings", 70.0)], pruned=pruned, maintenance=maintenance)
    assert "pruned 15 dead listings" in md
    assert "4 orphan products" in md
    assert "vacuum-analyzed 2 tables" in md
    assert "reclaimed 20.0 MB" in md
    assert "listings:vacuum_full (20.0 MB)" in md


def test_new_shop_parsers():
    import sundora, rangsemart, khaasfood

    # Sundora keeps beauty/perfumes and drops toys/glassware/LEGO
    assert sundora._keep_beauty({"product_type": "PERFUME", "vendor": "CLINIQUE"})
    assert sundora._keep_beauty({"product_type": "SKINCARE", "vendor": "ESTEE LAUDER"})
    assert not sundora._keep_beauty({"product_type": "TOYS", "vendor": "LEGO"})
    assert not sundora._keep_beauty({"product_type": "GLASSWARE", "vendor": "BOHEMIA"})

    # Rangs eMart parser
    r_html = '''
    <meta property="og:title" content="Philips Grinder Mixer | HL-7757 | 750W" />
    <meta property="og:image" content="https://rangsemart.com.bd/upload/Product/a.webp" />
    <div class="price"><span><strong>৳8,500</strong></span></div>
    <div class="regular_price"><span><strong>৳9,660</strong></span></div>
    <button>Add to Cart</button>
    '''
    r_rec = rangsemart.parse("https://rangsemart.com.bd/product-detail/philips-hl-7757", r_html)
    assert r_rec["title"] == "Philips Grinder Mixer | HL-7757 | 750W"
    assert r_rec["brand"] == "Philips"
    assert r_rec["sale_price"] == 8500
    assert r_rec["regular_price"] == 9660
    assert r_rec["in_stock"] is True

    # Khaas Food parser
    k_html = '''
    <meta property="og:title" content="Mixed Fruit Chutney" />
    <meta property="og:image" content="https://cdn.khaasfood.com/a.png" />
    <script>{"salePrice":135,"regularPrice":150,"isStockOut":false}</script>
    '''
    k_rec = khaasfood.parse("https://www.khaasfood.com/product/mixed-fruit-chutney", k_html)
    assert k_rec["title"] == "Mixed Fruit Chutney"
    assert k_rec["brand"] == "Khaas Food"
    assert k_rec["sale_price"] == 135
    assert k_rec["regular_price"] == 150
    assert k_rec["in_stock"] is True

