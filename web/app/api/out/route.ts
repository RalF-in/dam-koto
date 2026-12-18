import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9-]{2,40}$/;

/**
 * Privacy-friendly daily aggregate counter for outbound "Go to shop" clicks.
 * Stores only (Dhaka date, shop_id, count) — no cookies, no user IDs, no IPs.
 */
export async function POST(req: Request) {
  let shop = "";
  try {
    const body = (await req.json()) as { shop?: unknown };
    shop = typeof body.shop === "string" ? body.shop.trim().toLowerCase() : "";
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!SLUG_RE.test(shop)) {
    return new Response(null, { status: 400 });
  }
  try {
    await q(
      `insert into outbound_clicks (day, shop_id, clicks)
       select (now() at time zone 'Asia/Dhaka')::date, id, 1
       from shops where slug = $1 and active
       on conflict (day, shop_id)
       do update set clicks = outbound_clicks.clicks + 1`,
      [shop],
    );
  } catch (e) {
    console.error("outbound click count failed", e);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
