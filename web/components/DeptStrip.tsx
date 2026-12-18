import Link from "next/link";
import { ACTIVE_DEPARTMENTS, typesIn } from "@/lib/categories";
import { dict, digits, type Lang } from "@/lib/i18n";

function DeptIcon({ slug }: { slug: string }) {
  switch (slug) {
    case "deals":
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><circle cx="7" cy="7" r="1.5" /></svg>;
    case "beauty":
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z" /></svg>;
    case "electronics":
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M2 20h20" /></svg>;
    case "clothing":
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M16 3l5 3-2 5-3-1v11H8V10l-3 1-2-5 5-3a4 4 0 0 0 8 0z" /></svg>;
    case "home":
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" /><path d="M9 21v-6h6v6" /></svg>;
    default:
      return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>;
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
          <span className="deptcard-icon"><DeptIcon slug="deals" /></span>
          <span className="deptcard-name">{t.deals}</span>
          <span className="deptcard-meta">{t.allDealsTag}</span>
        </Link>
        {ACTIVE_DEPARTMENTS.map((d) => {
          const n = countFor(d.slug);
          return (
            <Link key={d.slug} className="deptcard lift" href={`/c/${d.slug}`}>
              <span className="deptcard-icon"><DeptIcon slug={d.slug} /></span>
              <span className="deptcard-name">{d[lang]}</span>
              <span className="deptcard-meta">{n > 0 ? t.itemsCount(digits(n.toLocaleString("en-IN"), lang), n) : t.browse}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
