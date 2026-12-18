import { q, writeTx } from "@/lib/db";
import { signVerifiedEmail, siteUrl } from "@/lib/alerts";
import { alertCookieHeader } from "@/lib/alerts-db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const base = siteUrl(req);
  const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) {
    return Response.redirect(`${base}/alerts?error=invalid`, 303);
  }

  try {
    const rows = await q<{ id: string; email: string; manage_token: string }>(
      `select id, email, manage_token from alert_subscribers where verify_token = $1 limit 1`,
      [token],
    );
    const sub = rows[0];
    if (!sub) {
      return Response.redirect(`${base}/alerts?error=invalid`, 303);
    }

    await writeTx([
      [
        `update alert_subscribers
         set verified_at = coalesce(verified_at, now()),
             verify_attempts = 0
         where id = $1`,
        [sub.id],
      ],
      [
        `update price_alerts
         set status = 'active', updated_at = now()
         where subscriber_id = $1 and status = 'pending'`,
        [sub.id],
      ],
    ]);

    const cookieVal = await signVerifiedEmail(sub.email);
    const dest = `${base}/alerts?t=${encodeURIComponent(sub.manage_token)}&verified=1`;
    return new Response(null, {
      status: 303,
      headers: {
        Location: dest,
        "Set-Cookie": alertCookieHeader(cookieVal, req),
      },
    });
  } catch (e) {
    console.error("verify alert failed", e);
    return Response.redirect(`${base}/alerts?error=invalid`, 303);
  }
}
