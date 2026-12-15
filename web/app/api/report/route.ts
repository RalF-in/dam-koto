import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

const REASONS = new Set(["price", "stock", "product", "other"]);
const MAX_OPEN = 3000; // keeps the free database safe from a flood of reports

/**
 * A visitor says one shop's listing has a wrong price or wrong info.
 * One open row per listing and reason; a repeat only bumps its count.
 * scrapers/recheck.py (GitHub Actions, every few hours) re-fetches the shop page and closes it.
 */
export async function POST(req: Request) {
  let body: { listing?: unknown; reason?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const listing = Number(body.listing);
  const reason = String(body.reason ?? "");
  const note = typeof body.note === "string" ? body.note.replace(/\s+/g, " ").trim().slice(0, 300) || null : null;
  if (!Number.isSafeInteger(listing) || listing <= 0 || !REASONS.has(reason)) {
    return Response.json({ ok: false }, { status: 400 });
  }
  try {
    await q(
      `insert into reports (listing_id, reason, note, seen_price, seen_stock)
       select l.id, $2, $3, sl.price, sl.in_stock
       from listings l left join site_listing sl on sl.id = l.id
       where l.id = $1 and (select count(*) from reports where checked_at is null) < ${MAX_OPEN}
       on conflict (listing_id, reason) where checked_at is null
       do update set n = reports.n + 1, last_at = now(), note = coalesce(excluded.note, reports.note)`,
      [listing, reason, note],
    );
  } catch (e) {
    console.error("report failed", e);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true });
}
