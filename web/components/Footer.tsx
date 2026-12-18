import Link from "next/link";
import { ACTIVE_DEPARTMENTS } from "@/lib/categories";
import { dict, type Lang } from "@/lib/i18n";

export default function Footer({ lang }: { lang: Lang }) {
  const t = dict(lang);
  return (
    <footer className="site-foot">
      <div className="barcode" aria-hidden="true"></div>
      <div className="foot-grid">
        <div className="foot-brand">
          <div className="foot-name">
            <b>{t.brand}</b>
            <span lang={lang === "en" ? "bn" : "en"}>{t.brand2}</span>
          </div>
          <p className="foot-note">{t.foot}</p>
        </div>
        <nav aria-label={t.footerBrowse} className="foot-col">
          <h2>{t.footerBrowse}</h2>
          <ul>
            <li><Link href="/drops">{t.dropsNav}</Link></li>
            <li><Link href="/deals">{t.deals}</Link></li>
            {ACTIVE_DEPARTMENTS.map((g) => (
              <li key={g.slug}><Link href={`/c/${g.slug}`}>{g[lang]}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t.footerAbout} className="foot-col">
          <h2>{t.footerAbout}</h2>
          <ul>
            <li><Link href="/shops">{t.shopsDir}</Link></li>
            <li><Link href="/about">{t.about}</Link></li>
            <li><Link href="/saved">{t.saved}</Link></li>
            <li><Link href="/alerts">{t.alertsNav}</Link></li>
            <li><Link href="/contact">{t.contactNav}</Link></li>
            <li><Link href="/privacy">{t.privacyNav}</Link></li>
            <li><Link href="/terms">{t.termsNav}</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
