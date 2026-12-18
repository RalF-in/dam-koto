import { q } from "@/lib/db";
import { siteUrl } from "@/lib/alerts";

export const dynamic = "force-dynamic";

async function unsubscribeByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) return null;
  const rows = await q<{ manage_token: string }>(
    `update price_alerts pa
     set status = 'unsubscribed', updated_at = now()
     from alert_subscribers sub
     where pa.subscriber_id = sub.id and pa.unsubscribe_token = $1
     returning sub.manage_token`,
    [token],
  );
  return rows[0]?.manage_token ?? null;
}

export async function GET(req: Request) {
  const base = siteUrl(req);
  const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
  try {
    const manageToken = await unsubscribeByToken(token);
    if (!manageToken) {
      return Response.redirect(`${base}/alerts?error=invalid`, 303);
    }
    return Response.redirect(`${base}/alerts?t=${encodeURIComponent(manageToken)}&unsub=1`, 303);
  } catch (e) {
    console.error("unsubscribe failed", e);
    return Response.redirect(`${base}/alerts?error=invalid`, 303);
  }
}

/** RFC 8058 one-click unsubscribe POST endpoint used by email clients. */
export async function POST(req: Request) {
  let token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
  if (!token) {
    try {
      const ct = req.headers.get("content-type") ?? "";
      if (ct.includes("application/json")) {
        const b = (await req.json()) as { token?: unknown };
        if (typeof b.token === "string") token = b.token.trim();
      } else {
        const text = await req.text();
        token = new URLSearchParams(text).get("token")?.trim() ?? "";
      }
    } catch {}
  }
  try {
    const manageToken = await unsubscribeByToken(token);
    if (!manageToken) return Response.json({ ok: false }, { status: 404 });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("one-click unsubscribe failed", e);
    return Response.json({ ok: false }, { status: 503 });
  }
}
