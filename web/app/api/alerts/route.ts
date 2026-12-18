import { q } from "@/lib/db";
import { getItemsByKeysMap } from "@/lib/data";
import {
  MAX_ALERTS_PER_EMAIL,
  MAX_TOTAL_ALERTS,
  MAX_VERIFY_ATTEMPTS,
  VERIFY_COOLDOWN_SEC,
  normalizeEmail,
  parseTargetPrice,
  randomToken,
  siteUrl,
} from "@/lib/alerts";
import { getVerifiedCookieEmail } from "@/lib/alerts-db";
import { buildVerifyEmail, sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { key?: unknown; email?: unknown; targetPrice?: unknown; lang?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot field for bots
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return Response.json({ ok: true, status: "active" });
  }

  const rawKey = typeof body.key === "string" ? body.key.trim() : "";
  if (!/^[pl]\d{1,15}$/.test(rawKey)) {
    return Response.json({ ok: false, error: "invalid_item" }, { status: 400 });
  }

  const targetPrice = parseTargetPrice(body.targetPrice);
  if (targetPrice === "invalid") {
    return Response.json({ ok: false, error: "invalid_target" }, { status: 400 });
  }

  const cookieEmail = await getVerifiedCookieEmail();
  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const email = rawEmail ? normalizeEmail(rawEmail) : cookieEmail;
  if (!email) {
    return Response.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";

  try {
    const found = await getItemsByKeysMap([rawKey]);
    const item = found[rawKey];
    if (!item) {
      return Response.json({ ok: false, error: "not_found" }, { status: 404 });
    }

    const itemKey = item.key;
    const productId = itemKey.startsWith("p") ? Number(itemKey.slice(1)) : null;
    const listingId = itemKey.startsWith("l") ? Number(itemKey.slice(1)) : null;

    const existingSubRows = await q<{
      id: string;
      lang: string;
      verified_at: string | null;
      verify_token: string | null;
      verify_sent_at: string | null;
      verify_attempts: number;
      manage_token: string;
    }>(
      `select id, lang, verified_at, verify_token, verify_sent_at, verify_attempts, manage_token
       from alert_subscribers where email = $1 limit 1`,
      [email],
    );
    const existingSub = existingSubRows[0];
    const isBrowserVerified = Boolean(existingSub?.verified_at) && cookieEmail === email;

    let subscriberId: number;
    let manageToken: string;
    let verifyToken: string | null = existingSub?.verify_token ?? null;
    let shouldSendVerify = false;
    let emailLang: "en" | "bn" = lang;

    if (!existingSub) {
      // Check global capacity before inserting a brand-new subscriber/alert
      const totRows = await q<{ n: string }>(
        `select count(*) n from price_alerts where status in ('pending', 'active')`,
      );
      if (Number(totRows[0]?.n ?? 0) >= MAX_TOTAL_ALERTS) {
        return Response.json({ ok: false, error: "capacity" }, { status: 503 });
      }
      verifyToken = randomToken(24);
      manageToken = randomToken(24);
      const inserted = await q<{ id: string }>(
        `insert into alert_subscribers (email, lang, verify_token, verify_sent_at, verify_attempts, manage_token)
         values ($1, $2, $3, now(), 1, $4)
         returning id`,
        [email, lang, verifyToken, manageToken],
      );
      subscriberId = Number(inserted[0].id);
      shouldSendVerify = true;
    } else {
      subscriberId = Number(existingSub.id);
      manageToken = existingSub.manage_token;
      if (existingSub.verified_at && !isBrowserVerified) {
        emailLang = existingSub.lang === "bn" ? "bn" : "en";
      }

      if (!isBrowserVerified) {
        const lastSentMs = existingSub.verify_sent_at ? new Date(existingSub.verify_sent_at).getTime() : 0;
        const elapsedMs = Date.now() - lastSentMs;
        const withinHour = elapsedMs < 3600_000;
        const withinCooldown = elapsedMs < VERIFY_COOLDOWN_SEC * 1000;
        if (withinHour && Number(existingSub.verify_attempts ?? 0) >= MAX_VERIFY_ATTEMPTS) {
          return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
        }
        verifyToken = verifyToken || randomToken(24);
        if (!withinCooldown) {
          shouldSendVerify = true;
          await q(
            `update alert_subscribers
             set lang = case when verified_at is null then $2 else lang end,
                 verify_token = $3,
                 verify_sent_at = now(),
                 verify_attempts = case when verify_sent_at is not null and verify_sent_at > now() - interval '1 hour'
                                        then verify_attempts + 1 else 1 end
             where id = $1`,
            [subscriberId, lang, verifyToken],
          );
        } else if (!existingSub.verified_at) {
          await q(`update alert_subscribers set lang = $2 where id = $1`, [subscriberId, lang]);
        }
      } else {
        await q(`update alert_subscribers set lang = $2 where id = $1`, [subscriberId, lang]);
      }
    }

    // Check existing alert for this subscriber + itemKey (or unmerged rawKey)
    const existingAlertRows = await q<{ id: string; status: string }>(
      `select id, status from price_alerts where subscriber_id = $1 and item_key = any($2::text[]) limit 1`,
      [subscriberId, itemKey === rawKey ? [itemKey] : [itemKey, rawKey]],
    );

    if (!existingAlertRows.length) {
      const [totRows, userRows] = await Promise.all([
        q<{ n: string }>(`select count(*) n from price_alerts where status in ('pending', 'active')`),
        q<{ n: string }>(
          `select count(*) n from price_alerts where subscriber_id = $1 and status in ('pending', 'active')`,
          [subscriberId],
        ),
      ]);
      if (Number(totRows[0]?.n ?? 0) >= MAX_TOTAL_ALERTS) {
        return Response.json({ ok: false, error: "capacity" }, { status: 503 });
      }
      if (Number(userRows[0]?.n ?? 0) >= MAX_ALERTS_PER_EMAIL) {
        return Response.json({ ok: false, error: "limit_reached" }, { status: 429 });
      }
    }

    const status = isBrowserVerified ? "active" : "pending";
    const unsubToken = randomToken(24);

    if (existingAlertRows.length) {
      if (isBrowserVerified || existingAlertRows[0].status !== "active") {
        await q(
          `update price_alerts
           set item_key = $2,
               product_id = $3,
               listing_id = $4,
               target_price = $5,
               baseline_price = $6,
               was_in_stock = $7,
               last_notified_price = null,
               status = $8,
               updated_at = now()
           where id = $1`,
          [existingAlertRows[0].id, itemKey, productId, listingId, targetPrice, item.bestPrice, item.anyStock, status],
        );
      }
    } else {
      await q(
        `insert into price_alerts
           (subscriber_id, item_key, product_id, listing_id, target_price, baseline_price, was_in_stock, status, unsubscribe_token)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         on conflict (subscriber_id, item_key) do update set
           product_id = excluded.product_id,
           listing_id = excluded.listing_id,
           target_price = excluded.target_price,
           baseline_price = excluded.baseline_price,
           was_in_stock = excluded.was_in_stock,
           last_notified_price = null,
           status = excluded.status,
           updated_at = now()`,
        [subscriberId, itemKey, productId, listingId, targetPrice, item.bestPrice, item.anyStock, status, unsubToken],
      );
    }

    if (shouldSendVerify && verifyToken) {
      const base = siteUrl(req);
      const verifyUrl = `${base}/api/alerts/verify?token=${encodeURIComponent(verifyToken)}`;
      const manageUrl = `${base}/alerts?t=${encodeURIComponent(manageToken)}`;
      const mail = buildVerifyEmail({
        lang: emailLang,
        productName: item.name,
        currentPrice: item.bestPrice,
        targetPrice,
        verifyUrl,
        manageUrl,
      });
      const sent = await sendEmail({ to: email, ...mail });
      if (!sent.ok) {
        return Response.json({ ok: false, error: "email_failed" }, { status: 502 });
      }
    }

    return Response.json({
      ok: true,
      status,
      email,
      targetPrice,
      itemKey,
      managePath: isBrowserVerified ? `/alerts?t=${encodeURIComponent(manageToken)}` : undefined,
    });
  } catch (e) {
    console.error("create alert failed", e);
    return Response.json({ ok: false, error: "server_error" }, { status: 503 });
  }
}
