import { findVerifiedSubscriberByEmail, getAlertsForSubscriber, getVerifiedCookieEmail } from "@/lib/alerts-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const email = await getVerifiedCookieEmail();
  if (!email) {
    return Response.json({ verified: false, email: null, managePath: null, alerts: [] });
  }
  try {
    const sub = await findVerifiedSubscriberByEmail(email);
    if (!sub) {
      return Response.json({ verified: false, email: null, managePath: null, alerts: [] });
    }
    const alerts = await getAlertsForSubscriber(sub.id);
    return Response.json({
      verified: true,
      email: sub.email,
      managePath: `/alerts?t=${encodeURIComponent(sub.manageToken)}`,
      alerts,
    });
  } catch (e) {
    console.error("alerts/me failed", e);
    return Response.json({ verified: false, email: null, managePath: null, alerts: [] }, { status: 503 });
  }
}
