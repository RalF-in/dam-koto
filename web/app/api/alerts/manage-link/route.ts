import { q } from "@/lib/db";
import { MAX_VERIFY_ATTEMPTS, normalizeEmail, siteUrl } from "@/lib/alerts";
import { buildManageLinkEmail, sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { email?: unknown; lang?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return Response.json({ ok: true });
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return Response.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const lang = body.lang === "bn" ? "bn" : "en";

  try {
    const rows = await q<{
      id: string;
      manage_token: string;
      verify_sent_at: string | null;
      verify_attempts: number;
    }>(
      `select id, manage_token, verify_sent_at, verify_attempts
       from alert_subscribers
       where email = $1 and verified_at is not null
       limit 1`,
      [email],
    );
    const sub = rows[0];
    if (!sub) {
      // Return generic ok so attackers cannot probe registered emails
      return Response.json({ ok: true });
    }

    const lastSentMs = sub.verify_sent_at ? new Date(sub.verify_sent_at).getTime() : 0;
    const withinHour = Date.now() - lastSentMs < 3600_000;
    if (withinHour && Number(sub.verify_attempts ?? 0) >= MAX_VERIFY_ATTEMPTS) {
      return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
    }

    await q(
      `update alert_subscribers
       set verify_sent_at = now(),
           verify_attempts = case when verify_sent_at is not null and verify_sent_at > now() - interval '1 hour'
                                  then verify_attempts + 1 else 1 end
       where id = $1`,
      [sub.id],
    );

    const manageUrl = `${siteUrl(req)}/alerts?t=${encodeURIComponent(sub.manage_token)}`;
    const mail = buildManageLinkEmail({ lang, manageUrl });
    await sendEmail({ to: email, ...mail });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("manage-link failed", e);
    return Response.json({ ok: false, error: "server_error" }, { status: 503 });
  }
}
