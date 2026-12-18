import { q } from "@/lib/db";
import { getItemsByKeysMap } from "@/lib/data";
import { parseTargetPrice } from "@/lib/alerts";
import { getVerifiedCookieEmail } from "@/lib/alerts-db";

export const dynamic = "force-dynamic";

type AuthorizedAlert = {
  id: number;
  subscriberId: number;
  itemKey: string;
  status: string;
  verifiedAt: string | null;
};

async function authorize(req: Request, rawId: string, bodyToken?: string): Promise<AuthorizedAlert | null> {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  const urlToken = new URL(req.url).searchParams.get("t")?.trim() ?? "";
  const hdrToken = req.headers.get("x-manage-token")?.trim() ?? "";
  const manageToken = (bodyToken?.trim() || urlToken || hdrToken);
  const cookieEmail = await getVerifiedCookieEmail();

  if (!manageToken && !cookieEmail) return null;

  const rows = await q<{
    id: string;
    subscriber_id: string;
    item_key: string;
    status: string;
    verified_at: string | null;
    email: string;
    manage_token: string;
  }>(
    `select pa.id, pa.subscriber_id, pa.item_key, pa.status, sub.verified_at, sub.email, sub.manage_token
     from price_alerts pa
     join alert_subscribers sub on sub.id = pa.subscriber_id
     where pa.id = $1
     limit 1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;

  const tokenMatch = Boolean(manageToken) && row.manage_token === manageToken;
  const cookieMatch = Boolean(cookieEmail) && Boolean(row.verified_at) && row.email === cookieEmail;
  if (!tokenMatch && !cookieMatch) return null;

  return {
    id: Number(row.id),
    subscriberId: Number(row.subscriber_id),
    itemKey: row.item_key,
    status: row.status,
    verifiedAt: row.verified_at,
  };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: { targetPrice?: unknown; status?: unknown; t?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  try {
    const auth = await authorize(req, id, typeof body.t === "string" ? body.t : undefined);
    if (!auth) return Response.json({ ok: false, error: "unauthorized" }, { status: 403 });

    const nextStatus =
      body.status === "active" || body.status === "unsubscribed" ? body.status : undefined;
    if (nextStatus === "active" && !auth.verifiedAt) {
      return Response.json({ ok: false, error: "unverified" }, { status: 400 });
    }

    const hasTarget = Object.prototype.hasOwnProperty.call(body, "targetPrice");
    const parsedTarget = hasTarget ? parseTargetPrice(body.targetPrice) : undefined;
    if (parsedTarget === "invalid") {
      return Response.json({ ok: false, error: "invalid_target" }, { status: 400 });
    }

    if (!hasTarget && !nextStatus) {
      return Response.json({ ok: false, error: "nothing_to_update" }, { status: 400 });
    }

    const items = await getItemsByKeysMap([auth.itemKey]);
    const live = items[auth.itemKey];

    const updated = await q<{
      id: string;
      target_price: number | null;
      status: string;
      baseline_price: number;
    }>(
      `update price_alerts
       set target_price = case when $2::boolean then $3::int else target_price end,
           status = coalesce($4::text, status),
           baseline_price = coalesce($5::int, baseline_price),
           was_in_stock = coalesce($6::boolean, was_in_stock),
           last_notified_price = null,
           updated_at = now()
       where id = $1
       returning id, target_price, status, baseline_price`,
      [
        auth.id,
        hasTarget,
        hasTarget ? (parsedTarget as number | null) : null,
        nextStatus ?? null,
        live?.bestPrice ?? null,
        live ? live.anyStock : null,
      ],
    );

    return Response.json({
      ok: true,
      alert: {
        id: Number(updated[0].id),
        targetPrice: updated[0].target_price == null ? null : Number(updated[0].target_price),
        status: updated[0].status,
        baselinePrice: Number(updated[0].baseline_price),
      },
    });
  } catch (e) {
    console.error("patch alert failed", e);
    return Response.json({ ok: false, error: "server_error" }, { status: 503 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const auth = await authorize(req, id);
    if (!auth) return Response.json({ ok: false, error: "unauthorized" }, { status: 403 });
    await q(`delete from price_alerts where id = $1 and subscriber_id = $2`, [auth.id, auth.subscriberId]);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("delete alert failed", e);
    return Response.json({ ok: false, error: "server_error" }, { status: 503 });
  }
}
