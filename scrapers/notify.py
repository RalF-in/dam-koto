"""Send price-drop alert emails after nightly crawls and re-checks.

Evaluates active price alerts for verified subscribers against site_item, batches all
triggered items into one email per subscriber, and dispatches via Brevo or Resend HTTP API.

Usage: python scrapers/notify.py [--dry-run] [--limit 250]
"""
import argparse
import html
import os
import re
import urllib.parse
import requests
import db

MIN_DROP_TAKA = 10
MIN_DROP_RATIO = 0.01
DEFAULT_SITE_URL = "https://dam-koto.dam-koto-bd.workers.dev"
BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def should_trigger(
    best_price: int | None,
    any_stock: bool,
    target_price: int | None,
    baseline_price: int,
    was_in_stock: bool,
    last_notified_price: int | None,
) -> tuple[bool, str | None]:
    """Mirrors web/lib/alerts.ts shouldTriggerAlert()."""
    if not any_stock or best_price is None or best_price <= 0:
        return False, None

    if not was_in_stock:
        if target_price is not None and best_price > target_price:
            return False, None
        if last_notified_price is not None and best_price >= last_notified_price:
            return False, None
        return True, "back_in_stock"

    ref = last_notified_price if last_notified_price is not None else baseline_price
    min_drop = max(MIN_DROP_TAKA, int(ref * MIN_DROP_RATIO + 0.5))

    if target_price is not None:
        if best_price > target_price:
            return False, None
        if last_notified_price is None:
            return True, "target"
        return (True, "drop") if best_price <= last_notified_price - min_drop else (False, None)

    return (True, "drop") if best_price <= ref - min_drop else (False, None)


def fmt_taka(amount: int, lang: str = "en") -> str:
    n = abs(int(round(amount)))
    s = str(n)
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        groups = []
        while len(head) > 2:
            groups.insert(0, head[-2:])
            head = head[:-2]
        if head:
            groups.insert(0, head)
        formatted = ",".join(groups + [tail])
    else:
        formatted = s
    out = f"৳{formatted}"
    if amount < 0:
        out = f"-{out}"
    return out.translate(BN_DIGITS) if lang == "bn" else out


def _parse_sender() -> tuple[str, str, str]:
    raw = os.environ.get("ALERT_FROM_EMAIL", "").strip()
    m = re.match(r'^(?:"?([^"<]+?)"?\s*)?<([^>\s]+@[^>\s]+)>$', raw)
    if m:
        name = (m.group(1) or "Dam Koto").strip()
        email = m.group(2).strip()
        return f"{name} <{email}>", name, email
    if raw and "@" in raw:
        return f"Dam Koto <{raw}>", "Dam Koto", raw
    return "Dam Koto <alerts@damkoto.local>", "Dam Koto", "alerts@damkoto.local"


def build_digest_email(
    lang: str,
    items: list[dict],
    site_url: str,
    manage_url: str,
) -> tuple[str, str, str]:
    """Build (subject, html_body, text_body) for one combined alert digest email."""
    base = site_url.rstrip("/")
    is_bn = lang == "bn"

    if is_bn:
        if len(items) == 1:
            subject = f"দাম কমেছে: {items[0]['name']} — এখন {fmt_taka(items[0]['best_price'], 'bn')}"
        else:
            cnt = str(len(items)).translate(BN_DIGITS)
            subject = f"দাম কত: আপনার নজরে রাখা {cnt}টি পণ্যের দাম কমেছে"
        heading = "দাম কমেছে" if len(items) > 1 else "আপনার নজরে রাখা পণ্যের দাম কমেছে"
        intro = "আপনার নজরে রাখা নিচের পণ্যগুলোর স্টকের সবচেয়ে কম দাম এখন লক্ষ্য বা আগের দামের নিচে:"
        manage_label = "সব অ্যালার্ট দেখুন ও পরিবর্তন করুন"
    else:
        if len(items) == 1:
            subject = f"Price drop: {items[0]['name']} is now {fmt_taka(items[0]['best_price'], 'en')}"
        else:
            subject = f"Dam Koto: {len(items)} watched products dropped in price"
        heading = "Price alert" if len(items) == 1 else f"{len(items)} watched products dropped"
        intro = "Here are the latest in-stock price drops on products you are watching:"
        manage_label = "Manage all alerts"

    rows_html = []
    rows_text = []
    for it in items:
        prod_url = f"{base}/p/{urllib.parse.quote(str(it['item_key']))}"
        unsub_url = f"{base}/api/alerts/unsubscribe?token={urllib.parse.quote(str(it['unsubscribe_token']))}"
        price_str = fmt_taka(it["best_price"], lang)
        shop_str = str(it.get("best_shop_name") or "")
        reason = it.get("reason")
        prev_price = it.get("prev_price")
        target_price = it.get("target_price")

        if is_bn:
            if reason == "back_in_stock":
                note = f"আবার স্টকে এসেছে · {shop_str}"
            elif reason == "target" and target_price is not None:
                note = f"আপনার লক্ষ্য {fmt_taka(target_price, 'bn')} পূরণ · {shop_str}"
            elif prev_price and prev_price > it["best_price"]:
                diff = fmt_taka(prev_price - it["best_price"], "bn")
                note = f"{diff} কমেছে ({fmt_taka(prev_price, 'bn')} থেকে) · {shop_str}"
            else:
                note = shop_str
            view_label = "দোকান দেখুন"
            unsub_label = "এই অ্যালার্ট বন্ধ করুন"
        else:
            if reason == "back_in_stock":
                note = f"Back in stock at {shop_str}"
            elif reason == "target" and target_price is not None:
                note = f"Hit your {fmt_taka(target_price, 'en')} target at {shop_str}"
            elif prev_price and prev_price > it["best_price"]:
                diff = fmt_taka(prev_price - it["best_price"], "en")
                note = f"{diff} less (was {fmt_taka(prev_price, 'en')}) at {shop_str}"
            else:
                note = f"at {shop_str}"
            view_label = "View product"
            unsub_label = "Stop watching this item"

        rows_html.append(
            f"""<li style="list-style:none;padding:14px 0;border-top:1px solid #E6DEC9;">
  <div style="font-size:16px;font-weight:600;color:#1D1A16;">
    <a href="{html.escape(prod_url, quote=True)}" style="color:#1D1A16;text-decoration:none;">{html.escape(str(it['name']))}</a>
  </div>
  <div style="margin-top:4px;font-size:18px;font-weight:700;color:#1D5C57;">{html.escape(price_str)}</div>
  <div style="margin-top:2px;font-size:13px;color:#5E574C;">{html.escape(note)}</div>
  <div style="margin-top:8px;font-size:12px;">
    <a href="{html.escape(prod_url, quote=True)}" style="color:#1D1A16;font-weight:600;">{view_label}</a>
    &nbsp;·&nbsp;
    <a href="{html.escape(unsub_url, quote=True)}" style="color:#5E574C;">{unsub_label}</a>
  </div>
</li>"""
        )
        rows_text.append(f"- {it['name']}: {price_str} ({note})\n  {prod_url}\n  {unsub_label}: {unsub_url}")

    html_body = f"""<!doctype html>
<html lang="{html.escape(lang, quote=True)}">
<body style="margin:0;padding:24px 12px;background:#F5EFE3;color:#1D1A16;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.5;">
  <div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:1px solid #DFD2BA;border-radius:18px;padding:28px 24px;">
    <p style="margin:0 0 10px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#76561F;font-weight:700;">Dam Koto · দাম কত</p>
    <h1 style="margin:0 0 10px;font-size:22px;line-height:1.25;color:#1D1A16;">{html.escape(heading)}</h1>
    <p style="margin:0 0 16px;font-size:14px;color:#5E574C;">{html.escape(intro)}</p>
    <ul style="margin:0;padding:0;">{"".join(rows_html)}</ul>
    <hr style="border:0;border-top:1px solid #E6DEC9;margin:20px 0 14px;" />
    <p style="margin:0;font-size:13px;"><a href="{html.escape(manage_url, quote=True)}" style="color:#1D1A16;font-weight:600;">{manage_label}</a></p>
  </div>
</body>
</html>"""

    text_body = f"Dam Koto · দাম কত\n\n{heading}\n{intro}\n\n" + "\n\n".join(rows_text) + f"\n\n{manage_label}: {manage_url}"
    return subject, html_body, text_body


def send_email(
    to: str,
    subject: str,
    html_body: str,
    text_body: str,
    headers: dict[str, str] | None = None,
    dry_run: bool = False,
) -> tuple[bool, str | None]:
    brevo_key = os.environ.get("BREVO_API_KEY", "").strip()
    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    formatted, sender_name, sender_email = _parse_sender()

    if dry_run:
        print(f"[notify dry-run] to={to} subject={subject!r}")
        return True, "dry-run"

    if brevo_key:
        payload = {
            "sender": {"name": sender_name, "email": sender_email},
            "to": [{"email": to}],
            "subject": subject,
            "htmlContent": html_body,
            "textContent": text_body,
        }
        if headers:
            payload["headers"] = headers
        r = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "accept": "application/json",
                "content-type": "application/json",
                "api-key": brevo_key,
            },
            json=payload,
            timeout=20,
        )
        if not r.ok:
            return False, f"Brevo {r.status_code}: {r.text[:200]}"
        return True, None

    if resend_key:
        payload = {
            "from": formatted,
            "to": [to],
            "subject": subject,
            "html": html_body,
            "text": text_body,
        }
        if headers:
            payload["headers"] = headers
        r = requests.post(
            "https://api.resend.com/emails",
            headers={
                "authorization": f"Bearer {resend_key}",
                "content-type": "application/json",
            },
            json=payload,
            timeout=20,
        )
        if not r.ok:
            return False, f"Resend {r.status_code}: {r.text[:200]}"
        return True, None

    return True, "no-provider"


def run(dry_run: bool = False, limit: int = 250) -> int:
    has_provider = bool(os.environ.get("BREVO_API_KEY", "").strip() or os.environ.get("RESEND_API_KEY", "").strip())
    if not has_provider and not dry_run:
        print("No BREVO_API_KEY or RESEND_API_KEY configured; skipping alert dispatch.", flush=True)
        return 0

    conn = db.connect()
    db.migrate(conn)
    conn.execute("delete from alert_subscribers where verified_at is null and created_at < now() - interval '14 days'")

    site_url = (os.environ.get("SITE_URL", "").strip() or DEFAULT_SITE_URL).rstrip("/")

    rows = conn.execute(
        """with a as (
             select pa.id alert_id, pa.subscriber_id, pa.item_key, pa.target_price,
                    pa.baseline_price, pa.was_in_stock, pa.last_notified_price, pa.unsubscribe_token,
                    sub.email, sub.lang, sub.manage_token,
                    coalesce(
                      'p' || coalesce(pa.product_id, m.product_id),
                      case when pa.item_key ~ '^l[0-9]+$' and m2.product_id is not null then 'p' || m2.product_id end,
                      pa.item_key
                    ) as cur_key
             from price_alerts pa
             join alert_subscribers sub on sub.id = pa.subscriber_id
             left join matches m on pa.listing_id is not null and m.listing_id = pa.listing_id
             left join matches m2 on pa.item_key ~ '^l[0-9]+$' and m2.listing_id = substring(pa.item_key from 2)::bigint
             where pa.status = 'active' and sub.verified_at is not null
           )
           select a.alert_id, a.subscriber_id, a.item_key, a.cur_key, a.target_price,
                  a.baseline_price, a.was_in_stock, a.last_notified_price, a.unsubscribe_token,
                  a.email, a.lang, a.manage_token,
                  i.name, i.best_price, s.name best_shop_name, i.any_stock
           from a
           join site_item i on i.key = a.cur_key
           join shops s on s.slug = i.best_shop
           order by a.subscriber_id, a.alert_id"""
    ).fetchall()

    # Keep was_in_stock accurate when items go out of stock so back-in-stock alerts work later
    oos_ids = [r[0] for r in rows if not bool(r[15]) and bool(r[6])]
    if oos_ids and not dry_run:
        conn.execute("update price_alerts set was_in_stock = false, updated_at = now() where id = any(%s)", (oos_ids,))

    by_sub: dict[int, dict] = {}
    for r in rows:
        (
            alert_id, sub_id, _item_key, cur_key, target_price, baseline_price,
            was_in_stock, last_notified_price, unsub_token, email, lang, manage_token,
            name, best_price, best_shop_name, any_stock,
        ) = r
        trig, reason = should_trigger(
            best_price=best_price,
            any_stock=bool(any_stock),
            target_price=target_price,
            baseline_price=baseline_price,
            was_in_stock=bool(was_in_stock),
            last_notified_price=last_notified_price,
        )
        if not trig:
            continue
        grp = by_sub.setdefault(sub_id, {"email": email, "lang": lang, "manage_token": manage_token, "items": []})
        grp["items"].append({
            "alert_id": alert_id,
            "item_key": cur_key,
            "name": name,
            "best_price": best_price,
            "best_shop_name": best_shop_name,
            "prev_price": last_notified_price if last_notified_price is not None else baseline_price,
            "target_price": target_price,
            "reason": reason,
            "unsubscribe_token": unsub_token,
        })

    sent_emails, failed_emails = 0, 0
    for _sub_id, grp in list(by_sub.items())[:limit]:
        manage_url = f"{site_url}/alerts?t={urllib.parse.quote(grp['manage_token'])}"
        subject, html_body, text_body = build_digest_email(grp["lang"], grp["items"], site_url, manage_url)
        headers = None
        if len(grp["items"]) == 1:
            unsub_url = f"{site_url}/api/alerts/unsubscribe?token={urllib.parse.quote(grp['items'][0]['unsubscribe_token'])}"
            headers = {
                "List-Unsubscribe": f"<{unsub_url}>",
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            }
        ok, err = send_email(grp["email"], subject, html_body, text_body, headers=headers, dry_run=dry_run)
        if ok:
            sent_emails += 1
            if not dry_run:
                for it in grp["items"]:
                    pid = int(it["item_key"][1:]) if it["item_key"].startswith("p") else None
                    conn.execute(
                        """update price_alerts
                           set product_id = coalesce(product_id, %s),
                               last_notified_price = %s,
                               last_notified_at = now(),
                               was_in_stock = true,
                               updated_at = now()
                           where id = %s""",
                        (pid, it["best_price"], it["alert_id"]),
                    )
        else:
            failed_emails += 1
            print(f"ERROR sending alert to {grp['email']}: {err}", flush=True)

    print(f"SUMMARY subscribers_triggered={len(by_sub)} sent={sent_emails} failed={failed_emails}", flush=True)
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--limit", type=int, default=250)
    args = ap.parse_args()
    raise SystemExit(run(dry_run=args.dry_run, limit=args.limit))
