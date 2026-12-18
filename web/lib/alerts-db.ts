import "server-only";
import { cookies } from "next/headers";
import { q } from "./db";
import { ALERT_COOKIE, COOKIE_MAX_AGE_SEC, siteUrl, verifyEmailCookie } from "./alerts";
import { realImage } from "./data";

export type AlertRow = {
  id: number;
  itemKey: string;
  curKey: string;
  targetPrice: number | null;
  baselinePrice: number;
  wasInStock: boolean;
  lastNotifiedPrice: number | null;
  lastNotifiedAt: string | null;
  status: "pending" | "active" | "unsubscribed";
  name: string | null;
  brand: string | null;
  image: string | null;
  bestPrice: number | null;
  bestShopName: string | null;
  anyStock: boolean;
  low30: number | null;
};

export type SubscriberRow = {
  id: number;
  email: string;
  lang: "en" | "bn";
  verifiedAt: string | null;
  manageToken: string;
};

export async function getVerifiedCookieEmail(): Promise<string | null> {
  try {
    const store = await cookies();
    const raw = store.get(ALERT_COOKIE)?.value;
    return await verifyEmailCookie(raw);
  } catch {
    return null;
  }
}

export function alertCookieHeader(cookieValue: string, req?: Request): string {
  const secure = siteUrl(req).startsWith("https://") ? "; Secure" : "";
  return `${ALERT_COOKIE}=${cookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE_SEC}${secure}`;
}

export async function findSubscriberByManageToken(token: string): Promise<SubscriberRow | null> {
  if (!token || !/^[A-Za-z0-9_-]{16,80}$/.test(token)) return null;
  const rows = await q<{
    id: string;
    email: string;
    lang: string;
    verified_at: string | null;
    manage_token: string;
  }>(
    `select id, email, lang, verified_at, manage_token from alert_subscribers where manage_token = $1 limit 1`,
    [token],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: Number(r.id),
    email: r.email,
    lang: r.lang === "bn" ? "bn" : "en",
    verifiedAt: r.verified_at,
    manageToken: r.manage_token,
  };
}

export async function findVerifiedSubscriberByEmail(email: string): Promise<SubscriberRow | null> {
  const rows = await q<{
    id: string;
    email: string;
    lang: string;
    verified_at: string | null;
    manage_token: string;
  }>(
    `select id, email, lang, verified_at, manage_token
     from alert_subscribers
     where email = $1 and verified_at is not null
     limit 1`,
    [email],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    id: Number(r.id),
    email: r.email,
    lang: r.lang === "bn" ? "bn" : "en",
    verifiedAt: r.verified_at,
    manageToken: r.manage_token,
  };
}

export async function getAlertsForSubscriber(subscriberId: number): Promise<AlertRow[]> {
  const rows = await q(
    `with a as (
       select pa.*,
              coalesce(
                'p' || coalesce(pa.product_id, m.product_id),
                case when pa.item_key like 'l%' and m2.product_id is not null then 'p' || m2.product_id end,
                pa.item_key
              ) as cur_key
       from price_alerts pa
       left join matches m on pa.listing_id is not null and m.listing_id = pa.listing_id
       left join matches m2 on pa.item_key ~ '^l[0-9]+$' and m2.listing_id = substring(pa.item_key from 2)::bigint
       where pa.subscriber_id = $1
     )
     select a.id, a.item_key, a.cur_key, a.target_price, a.baseline_price, a.was_in_stock,
            a.last_notified_price, a.last_notified_at, a.status,
            i.name, i.brand, i.image_url, i.best_price, s.name best_shop_name, i.any_stock, i.low30
     from a
     left join site_item i on i.key = a.cur_key
     left join shops s on s.slug = i.best_shop
     order by (a.status = 'active') desc, (a.status = 'pending') desc, a.updated_at desc`,
    [subscriberId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    itemKey: String(r.item_key),
    curKey: String(r.cur_key),
    targetPrice: r.target_price == null ? null : Number(r.target_price),
    baselinePrice: Number(r.baseline_price),
    wasInStock: Boolean(r.was_in_stock),
    lastNotifiedPrice: r.last_notified_price == null ? null : Number(r.last_notified_price),
    lastNotifiedAt: r.last_notified_at ? new Date(r.last_notified_at as string).toISOString() : null,
    status: String(r.status) as AlertRow["status"],
    name: (r.name as string) ?? null,
    brand: (r.brand as string) ?? null,
    image: realImage(r.image_url as string | null),
    bestPrice: r.best_price == null ? null : Number(r.best_price),
    bestShopName: (r.best_shop_name as string) ?? null,
    anyStock: Boolean(r.any_stock),
    low30: r.low30 == null ? null : Number(r.low30),
  }));
}
