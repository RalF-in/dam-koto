import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict } from "@/lib/i18n";
import {
  findSubscriberByManageToken,
  findVerifiedSubscriberByEmail,
  getAlertsForSubscriber,
  getVerifiedCookieEmail,
  type SubscriberRow,
} from "@/lib/alerts-db";
import AlertsManager from "@/components/AlertsManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Price alerts", robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;

export default async function AlertsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);

  const rawToken = typeof sp.t === "string" ? sp.t.trim() : "";
  let sub: SubscriberRow | null = null;
  let invalidToken = sp.error === "invalid";

  if (rawToken) {
    sub = await findSubscriberByManageToken(rawToken);
    if (!sub) invalidToken = true;
  }
  if (!sub) {
    const cookieEmail = await getVerifiedCookieEmail();
    if (cookieEmail) sub = await findVerifiedSubscriberByEmail(cookieEmail);
  }

  const alerts = sub ? await getAlertsForSubscriber(sub.id) : [];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.alertsNav}</span>
      </nav>
      <section aria-labelledby="altitle">
        <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
          <div>
            <h1 id="altitle" style={{ fontSize: "2.25rem" }}>{t.alertsTitle}</h1>
            <p className="note">{t.alertsNote}</p>
          </div>
        </div>
        <AlertsManager
          lang={lang}
          subscriber={sub ? { email: sub.email, manageToken: sub.manageToken } : null}
          initialAlerts={alerts}
          verified={sp.verified === "1"}
          unsub={sp.unsub === "1"}
          invalidToken={invalidToken}
        />
      </section>
    </main>
  );
}
