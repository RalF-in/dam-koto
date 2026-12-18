import os, sys
from unittest.mock import patch
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scrapers"))
import notify


def test_should_trigger_rules():
    # Out of stock never triggers
    assert notify.should_trigger(800, False, 900, 1200, True, None) == (False, None)

    # First hit of target price triggers even for small drop
    assert notify.should_trigger(1000, True, 1000, 1005, True, None) == (True, "target")

    # Small fluctuation after notification does not re-trigger
    assert notify.should_trigger(995, True, 1000, 1200, True, 1000) == (False, None)

    # Meaningful further drop triggers
    assert notify.should_trigger(950, True, 1000, 1200, True, 1000) == (True, "drop")

    # Any-drop ignores noise < max(10, 1%)
    assert notify.should_trigger(4985, True, None, 5000, True, None) == (False, None)
    assert notify.should_trigger(4940, True, None, 5000, True, None) == (True, "drop")

    # Back in stock respects target price
    assert notify.should_trigger(1100, True, 1000, 1100, False, None) == (False, None)
    assert notify.should_trigger(980, True, 1000, 1100, False, None) == (True, "back_in_stock")
    assert notify.should_trigger(1100, True, None, 1100, False, None) == (True, "back_in_stock")


def test_build_digest_email_en_and_bn():
    items = [
        {
            "item_key": "p12",
            "name": "CeraVe <Gel> Cleanser",
            "best_price": 1200,
            "best_shop_name": "Shajgoj",
            "prev_price": 1450,
            "target_price": 1250,
            "reason": "target",
            "unsubscribe_token": "tok1",
        },
        {
            "item_key": "l99",
            "name": "Sunscreen SPF50+",
            "best_price": 900,
            "best_shop_name": "Beautybooth BD",
            "prev_price": 1100,
            "target_price": None,
            "reason": "drop",
            "unsubscribe_token": "tok2",
        },
    ]

    subj_en, html_en, text_en = notify.build_digest_email("en", items, "https://damkoto.test", "https://damkoto.test/alerts?t=m1")
    assert "2 watched products" in subj_en
    assert "CeraVe &lt;Gel&gt; Cleanser" in html_en
    assert "৳1,200" in html_en
    assert "https://damkoto.test/api/alerts/unsubscribe?token=tok1" in html_en
    assert "https://damkoto.test/api/alerts/unsubscribe?token=tok2" in html_en
    assert "https://damkoto.test/alerts?t=m1" in text_en

    subj_bn, html_bn, _ = notify.build_digest_email("bn", items[:1], "https://damkoto.test", "https://damkoto.test/alerts?t=m1")
    assert "১,২০০" in subj_bn
    assert "দাম কমেছে" in html_bn


def test_send_email_brevo_and_resend(monkeypatch):
    class FakeResp:
        ok = True
        status_code = 200
        text = "ok"

    monkeypatch.setenv("ALERT_FROM_EMAIL", "Dam Koto <alerts@example.com>")
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    monkeypatch.setenv("BREVO_API_KEY", "brevo-secret")
    with patch("notify.requests.post", return_value=FakeResp()) as post:
        ok, err = notify.send_email("u@example.com", "Subj", "<p>hi</p>", "hi", headers={"List-Unsubscribe": "<https://x>"})
        assert ok and err is None
        url = post.call_args.args[0]
        kw = post.call_args.kwargs
        assert url == "https://api.brevo.com/v3/smtp/email"
        assert kw["headers"]["api-key"] == "brevo-secret"
        assert kw["json"]["sender"] == {"name": "Dam Koto", "email": "alerts@example.com"}
        assert kw["json"]["to"] == [{"email": "u@example.com"}]

    monkeypatch.delenv("BREVO_API_KEY", raising=False)
    monkeypatch.setenv("RESEND_API_KEY", "resend-secret")
    with patch("notify.requests.post", return_value=FakeResp()) as post:
        ok, err = notify.send_email("u@example.com", "Subj", "<p>hi</p>", "hi")
        assert ok and err is None
        url = post.call_args.args[0]
        kw = post.call_args.kwargs
        assert url == "https://api.resend.com/emails"
        assert kw["headers"]["authorization"] == "Bearer resend-secret"
        assert kw["json"]["from"] == "Dam Koto <alerts@example.com>"
        assert kw["json"]["to"] == ["u@example.com"]
