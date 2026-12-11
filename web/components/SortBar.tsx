import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";
import type { Sort } from "@/lib/data";

/** Sort and "sold by more than one shop" as plain links, so they work without JavaScript. */
export default function SortBar({ lang, sort, multi, href, withRelevance }: {
  lang: Lang; sort: Sort; multi: boolean; href: (o: { sort?: Sort; multi?: boolean }) => string; withRelevance?: boolean;
}) {
  const t = dict(lang);
  const opts: [Sort, string][] = [
    ...(withRelevance ? [["relevance", lang === "bn" ? "প্রাসঙ্গিক" : "Best match"] as [Sort, string]] : []),
    ["price", t.sortPrice], ["unit", t.sortUnit], ["saving", t.sortSaving],
  ];
  return (
    <div className="toolbar">
      <div className="nav-links" role="group" aria-label={t.sort}>
        {opts.map(([k, label]) => (
          <Link key={k} className="chip small lift" href={href({ sort: k })} aria-pressed={sort === k} scroll={false}>{label}</Link>
        ))}
      </div>
      <Link className="check" href={href({ multi: !multi })} scroll={false} role="checkbox" aria-checked={multi} style={{ textDecoration: "none" }}>
        <input type="checkbox" checked={multi} readOnly tabIndex={-1} aria-hidden="true" />
        <span>{t.multi}</span>
      </Link>
    </div>
  );
}
