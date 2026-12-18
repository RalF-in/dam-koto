import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict, digits, fmtDate, tk } from "@/lib/i18n";
import { getShops } from "@/lib/data";
import { ACTIVE_DEPARTMENTS, groupName } from "@/lib/categories";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Tracked shops in Bangladesh",
  description: "All fixed-price online retailers checked nightly by Dam Koto, with delivery fees and free-shipping thresholds.",
};

export default async function ShopsPage({ searchParams }: { searchParams: Promise<{ dept?: string }> }) {
  const { dept } = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const allShops = await getShops();
  const activeDept = ACTIVE_DEPARTMENTS.some((d) => d.slug === dept) ? dept : undefined;
  const shops = activeDept ? allShops.filter((s) => s.departments.includes(activeDept as typeof s.departments[number])) : allShops;
  const totalItems = allShops.reduce((sum, s) => sum + s.itemCount, 0);
  const verifiedCount = allShops.filter((s) => s.delivery.verified).length;

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.shopsDir}</span>
      </nav>
      <section aria-labelledby="shops-title">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h1 id="shops-title" style={{ fontSize: "2.25rem" }}>{t.shopsTitle}</h1>
            <p className="note" style={{ maxWidth: "56ch" }}>{t.shopsNote}</p>
          </div>
        </div>

        <div className="stats-strip">
          <span className="badge soft">{digits(allShops.length, lang)} {t.shopsDir.toLowerCase()}</span>
          <span className="badge soft">{t.itemsCount(digits(totalItems.toLocaleString("en-IN"), lang), totalItems)}</span>
          <span className="badge soft">{t.verifiedCount(digits(verifiedCount, lang), digits(allShops.length, lang))}</span>
        </div>

        <nav className="cats" aria-label={t.categories}>
          <Link className="chip lift" href="/shops" aria-pressed={!activeDept}>{t.allShopsFilter}</Link>
          {ACTIVE_DEPARTMENTS.map((d) => (
            <Link key={d.slug} className="chip lift" href={`/shops?dept=${d.slug}`} aria-pressed={activeDept === d.slug}>
              {d[lang]}
            </Link>
          ))}
        </nav>

        <div className="shops-grid">
          {shops.map((s) => (
            <article className="shop-card glass" key={s.slug}>
              <div className="shop-card-head">
                <div>
                  <h2>{s.name}</h2>
                  <p className="note">
                    {t.itemsCount(digits(s.itemCount.toLocaleString("en-IN"), lang), s.itemCount)}
                    {s.lastDay ? ` · ${t.lastChecked(fmtDate(s.lastDay, lang))}` : ""}
                  </p>
                </div>
                <span className={s.delivery.verified ? "low-pill" : "shop-count-pill"}>
                  {s.delivery.verified ? t.verifiedFee : t.estimatedFee}
                </span>
              </div>

              {s.departments.length > 0 && (
                <div className="shop-tags">
                  {s.departments.map((d) => (
                    <Link key={d} className="shop-pill" href={`/c/${d}`}>{groupName(d, lang)}</Link>
                  ))}
                </div>
              )}

              <dl className="shop-dl">
                <div>
                  <dt>{t.inD}</dt>
                  <dd>{s.delivery.inside === 0 ? t.freeDel : tk(s.delivery.inside, lang)}</dd>
                </div>
                <div>
                  <dt>{t.outD}</dt>
                  <dd>{s.delivery.outside === 0 ? t.freeDel : tk(s.delivery.outside, lang)}</dd>
                </div>
                <div>
                  <dt>{t.pay}</dt>
                  <dd>{s.delivery.cod ? t.codYes : t.codNo}</dd>
                </div>
                <div>
                  <dt>{t.delCounted}</dt>
                  <dd>{s.delivery.freeOver ? t.freeOverLabel(tk(s.delivery.freeOver, lang)) : "—"}</dd>
                </div>
              </dl>

              <div className="shop-card-foot">
                <Link className="chip small primary lift" href={`/c/all?shop=${encodeURIComponent(s.slug)}`}>
                  {t.browseShop} →
                </Link>
                <div style={{ display: "flex", gap: "var(--space-xs)", alignItems: "center" }}>
                  {s.delivery.sourceUrl && (
                    <a className="note" href={s.delivery.sourceUrl} target="_blank" rel="noopener nofollow">
                      {t.feeSource} ↗
                    </a>
                  )}
                  <a className="chip small lift" href={s.baseUrl} target="_blank" rel="noopener nofollow">
                    {t.visitSite} ↗
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
