import Link from "next/link";
import { ACTIVE_DEPARTMENTS, typesIn } from "@/lib/categories";
import { dict, digits, type Lang } from "@/lib/i18n";

/** Warm boutique SVG illustrations tailored to Dam Koto's paper, gold foil, coral, garnet & teal palette. */
function DeptArt({ slug }: { slug: string }) {
  switch (slug) {
    case "deals":
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-deal-a" x1="14" y1="10" x2="46" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--goldhi)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
            <linearGradient id="dk-deal-b" x1="20" y1="14" x2="54" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fe6b37" />
              <stop offset="1" stopColor="var(--garnet)" />
            </linearGradient>
          </defs>
          {/* string tying tags */}
          <path d="M22 6c0 6 4 10 4 10M42 6c0 6-4 9-5 10" stroke="var(--goldlo)" strokeWidth="1.6" strokeLinecap="round" />
          {/* back gold tag */}
          <g transform="rotate(-11 26 34)">
            <rect x="13" y="15" width="24" height="36" rx="4" fill="url(#dk-deal-a)" stroke="var(--goldlo)" strokeWidth="1.4" />
            <circle cx="25" cy="21" r="2.6" fill="var(--color-paper)" stroke="var(--goldlo)" strokeWidth="1.2" />
            <path d="M18 30h14M18 36h10" stroke="var(--goldlo)" strokeWidth="1.5" strokeLinecap="round" opacity=".65" />
          </g>
          {/* front coral-garnet price tag */}
          <g transform="rotate(8 39 36)">
            <path d="M27 21a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v26l-12 7-12-7V21z" fill="url(#dk-deal-b)" stroke="var(--color-ink)" strokeOpacity=".22" strokeWidth="1.3" />
            <circle cx="39" cy="23.5" r="2.5" fill="var(--color-paper)" />
            {/* percent mark */}
            <circle cx="34.5" cy="33" r="2" fill="#FCF8F0" />
            <circle cx="43.5" cy="41" r="2" fill="#FCF8F0" />
            <path d="M44 31.5L34 42.5" stroke="#FCF8F0" strokeWidth="2.1" strokeLinecap="round" />
          </g>
          {/* subtle gold sparkle */}
          <path d="M54 14l1.2 3.2L58.4 18.4l-3.2 1.2L54 22.8l-1.2-3.2-3.2-1.2 3.2-1.2z" fill="var(--gold)" />
        </svg>
      );

    case "beauty":
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-bt-bottle" x1="18" y1="24" x2="38" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--goldhi)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
            <linearGradient id="dk-bt-jar" x1="32" y1="36" x2="54" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--b2)" />
              <stop offset="1" stopColor="var(--garnet)" stopOpacity=".72" />
            </linearGradient>
          </defs>
          {/* botanical leaf sprig behind */}
          <path d="M45 34c4-7 10-12 10-19-6 2-12 8-12 16" fill="var(--teal)" fillOpacity=".28" stroke="var(--teal)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M46 34c2-6 5-11 8-16" stroke="var(--teal)" strokeWidth="1.3" strokeLinecap="round" />
          {/* dropper serum bottle */}
          <rect x="23" y="9" width="8" height="10" rx="4" fill="var(--color-ink)" opacity=".85" />
          <rect x="20" y="18" width="14" height="5" rx="2" fill="var(--goldlo)" />
          <path d="M18 27a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V27z" fill="url(#dk-bt-bottle)" stroke="var(--goldlo)" strokeWidth="1.4" />
          <rect x="21" y="30" width="12" height="15" rx="2" fill="var(--color-paper)" fillOpacity=".88" />
          <path d="M24 35h6M24 39h4" stroke="var(--goldlo)" strokeWidth="1.4" strokeLinecap="round" />
          {/* cream jar overlapping right */}
          <rect x="31" y="38" width="22" height="15" rx="4" fill="url(#dk-bt-jar)" stroke="var(--color-ink)" strokeOpacity=".24" strokeWidth="1.3" />
          <rect x="30" y="34" width="24" height="5" rx="2.2" fill="var(--goldhi)" stroke="var(--goldlo)" strokeWidth="1.3" />
          <path d="M13 18l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="var(--gold)" />
        </svg>
      );

    case "electronics":
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-el-scr" x1="10" y1="14" x2="46" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--teal)" stopOpacity=".85" />
              <stop offset="1" stopColor="var(--b3)" />
            </linearGradient>
            <linearGradient id="dk-el-ph" x1="36" y1="22" x2="54" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--goldhi)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
          </defs>
          {/* laptop */}
          <rect x="9" y="14" width="38" height="26" rx="3.5" fill="var(--color-ink)" fillOpacity=".88" stroke="var(--gold)" strokeWidth="1.3" />
          <rect x="12.5" y="17.5" width="31" height="19" rx="1.8" fill="url(#dk-el-scr)" />
          {/* screen highlight arc */}
          <path d="M15 31c5-5 11-7 19-6" stroke="#FCF8F0" strokeOpacity=".65" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M5 42h42l-3 5H8l-3-5z" fill="var(--gold)" fillOpacity=".35" stroke="var(--goldlo)" strokeWidth="1.3" strokeLinejoin="round" />
          {/* smartphone overlapping right */}
          <rect x="37" y="23" width="18" height="31" rx="4" fill="url(#dk-el-ph)" stroke="var(--goldlo)" strokeWidth="1.5" />
          <rect x="40" y="27.5" width="12" height="20.5" rx="2" fill="var(--color-paper)" fillOpacity=".92" />
          <path d="M44 25h4" stroke="var(--goldlo)" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="46" cy="50.8" r="1.3" fill="var(--goldlo)" />
          {/* minimal wave pulse */}
          <path d="M14 9c3-2 7-2 10 0M16 11.5c2-1.2 4-1.2 6 0" stroke="var(--teal)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case "clothing":
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-cl-k" x1="12" y1="12" x2="44" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--b3)" />
              <stop offset="1" stopColor="var(--teal)" stopOpacity=".7" />
            </linearGradient>
            <linearGradient id="dk-cl-s" x1="32" y1="38" x2="56" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--goldhi)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
          </defs>
          {/* kurta / shirt silhouette with gold placket */}
          <path
            d="M21 11c2 3 4.5 4.5 7 4.5s5-1.5 7-4.5l11 6-3.5 10-5-1.8V50a2.5 2.5 0 0 1-2.5 2.5H21A2.5 2.5 0 0 1 18.5 50V25.2l-5 1.8L10 17l11-6z"
            fill="url(#dk-cl-k)"
            stroke="var(--teal)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* gold collar & placket trim */}
          <path d="M23 13c1.5 2 3.2 3 5 3s3.5-1 5-3M28 16v14" stroke="var(--goldlo)" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="28" cy="21" r="1" fill="var(--goldhi)" />
          <circle cx="28" cy="25.5" r="1" fill="var(--goldhi)" />
          {/* overlapping loafer / shoe */}
          <path
            d="M31 45c3.5 0 6-3.2 7.5-6.5l4.5 3.5c3.5 2.3 8.5 2 11.5 3.8 1.5.9 2 2.4 1.5 4.2-.4 1.3-1.4 2-3 2H32.5c-1.8 0-3-1.2-3-3v-1.2c0-1.6.7-2.8 1.5-2.8z"
            fill="url(#dk-cl-s)"
            stroke="var(--goldlo)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M31 49.5h24" stroke="var(--goldlo)" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case "home":
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-hm-ch" x1="12" y1="26" x2="44" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--b1)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
          </defs>
          {/* floor lamp arc & soft cream glow */}
          <path d="M46 53V18c0-5-4-8-9-8h-3" stroke="var(--goldlo)" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M28 16h12l-2.2-6h-7.6L28 16z" fill="var(--goldhi)" stroke="var(--goldlo)" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M29 17l-3 7h16l-3-7" fill="var(--goldhi)" fillOpacity=".28" />
          <path d="M41 53h10" stroke="var(--goldlo)" strokeWidth="1.7" strokeLinecap="round" />
          {/* warm cushioned armchair */}
          <path d="M13 30a5 5 0 0 1 5-5h17a5 5 0 0 1 5 5v9H13v-9z" fill="url(#dk-hm-ch)" stroke="var(--goldlo)" strokeWidth="1.4" />
          <rect x="9" y="34" width="6" height="14" rx="3" fill="var(--gold)" stroke="var(--goldlo)" strokeWidth="1.3" />
          <rect x="38" y="34" width="6" height="14" rx="3" fill="var(--gold)" stroke="var(--goldlo)" strokeWidth="1.3" />
          <rect x="13" y="38" width="27" height="10" rx="3" fill="var(--b2)" stroke="var(--goldlo)" strokeWidth="1.3" />
          <path d="M15 48l-1.5 5.5M38 48l1.5 5.5" stroke="var(--goldlo)" strokeWidth="1.8" strokeLinecap="round" />
          {/* potted plant accent */}
          <path d="M47 45h9l-1.5 8h-6L47 45z" fill="var(--garnet)" fillOpacity=".7" stroke="var(--color-ink)" strokeOpacity=".25" strokeWidth="1.2" />
          <path d="M51.5 45c0-5-3.5-8-3.5-11 2.5 1 4 3.5 4 6 0-3 2-5.5 4.5-6.5 0 3.5-2.5 6.5-5 11.5z" fill="var(--teal)" fillOpacity=".6" stroke="var(--teal)" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" width="46" height="46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="dk-gr-bsk" x1="12" y1="30" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="var(--goldhi)" />
              <stop offset="1" stopColor="var(--gold)" />
            </linearGradient>
          </defs>
          {/* milk bottle & greens peeking above basket */}
          <path d="M21 15h6l1 5v12h-8V20l1-5z" fill="var(--color-paper)" stroke="var(--teal)" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="20.5" y="13" width="7" height="3" rx="1" fill="var(--teal)" />
          <path d="M35 31c1-8 5-14 11-15-1 6-4 12-9 15" fill="var(--teal)" fillOpacity=".32" stroke="var(--teal)" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M43 31c2-5 6-9 10-9-1 4-4 8-8 9" fill="var(--teal)" fillOpacity=".24" stroke="var(--teal)" strokeWidth="1.3" strokeLinejoin="round" />
          {/* honey jar */}
          <rect x="29" y="21" width="12" height="12" rx="3" fill="var(--b1)" stroke="var(--goldlo)" strokeWidth="1.3" />
          <rect x="30.5" y="18.5" width="9" height="3" rx="1" fill="var(--goldlo)" />
          {/* woven market basket */}
          <path d="M10 31h44l-4.5 18a4 4 0 0 1-3.9 3H18.4a4 4 0 0 1-3.9-3L10 31z" fill="url(#dk-gr-bsk)" stroke="var(--goldlo)" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="8" y="28.5" width="48" height="4.5" rx="2.2" fill="var(--goldhi)" stroke="var(--goldlo)" strokeWidth="1.4" />
          {/* woven basket lines */}
          <path d="M19 37h26M21 43h22M26 33l-1.5 17M38 33l1.5 17" stroke="var(--goldlo)" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
  }
}

export default function DeptStrip({ lang, counts }: { lang: Lang; counts: Record<string, number> }) {
  const t = dict(lang);
  const countFor = (slug: string) => typesIn(slug).reduce((s, k) => s + (counts[k] ?? 0), 0);

  return (
    <section aria-labelledby="depttitle" className="reveal in">
      <div className="head" style={{ paddingTop: "var(--space-lg)" }}>
        <div>
          <h2 id="depttitle">{t.browseDepts}</h2>
          <p className="note">{t.deptsNote}</p>
        </div>
      </div>
      <div className="deptgrid">
        <Link className="deptcard deptcard-deals lift" href="/deals">
          <span className="deptcard-art"><DeptArt slug="deals" /></span>
          <span className="deptcard-name">{t.deals}</span>
          <span className="deptcard-meta">{t.allDealsTag}</span>
        </Link>
        {ACTIVE_DEPARTMENTS.map((d) => {
          const n = countFor(d.slug);
          return (
            <Link key={d.slug} className="deptcard lift" href={`/c/${d.slug}`}>
              <span className="deptcard-art"><DeptArt slug={d.slug} /></span>
              <span className="deptcard-name">{d[lang]}</span>
              <span className="deptcard-meta">{n > 0 ? t.itemsCount(digits(n.toLocaleString("en-IN"), lang), n) : t.browse}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
