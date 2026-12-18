import Link from "next/link";
import { dict, digits, type Lang } from "@/lib/i18n";
import type { ShopSummary } from "@/lib/data";

export default function TrustStrip({ lang, shopCount, sampleShops }: { lang: Lang; shopCount: number; sampleShops: ShopSummary[] }) {
  const t = dict(lang);
  return (
    <section className="trust glass reveal" aria-labelledby="trust-title">
      <div className="trust-head">
        <h2 id="trust-title">{t.trustTitle}</h2>
        <div className="trust-actions">
          <Link className="chip small lift" href="/shops">{t.viewAllShops} →</Link>
          <Link className="chip small lift" href="/about">{t.howItWorks}</Link>
        </div>
      </div>
      <div className="trust-cols">
        <div className="trust-item">
          <h3>{t.trustP1Title(digits(shopCount, lang))}</h3>
          <p>{t.trustP1Body}</p>
        </div>
        <div className="trust-item">
          <h3>{t.trustP2Title}</h3>
          <p>{t.trustP2Body}</p>
        </div>
        <div className="trust-item">
          <h3>{t.trustP3Title}</h3>
          <p>{t.trustP3Body}</p>
        </div>
      </div>
      {sampleShops.length > 0 && (
        <div className="trust-shops">
          {sampleShops.map((s) => (
            <Link key={s.slug} className="shop-pill" href={`/c/all?shop=${encodeURIComponent(s.slug)}`}>
              {s.name}
            </Link>
          ))}
          <Link className="shop-pill" href="/shops" style={{ fontWeight: 600 }}>
            + {t.shopsDir} →
          </Link>
        </div>
      )}
    </section>
  );
}
