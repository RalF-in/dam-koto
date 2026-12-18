import Link from "next/link";
import { ACTIVE_DEPARTMENTS, departmentOfSlug } from "@/lib/categories";
import { dict, type Lang } from "@/lib/i18n";

export default function CatChips({ lang, current, className = "" }: { lang: Lang; current?: string; className?: string }) {
  const t = dict(lang);
  const dept = current ? departmentOfSlug(current) : undefined;
  return (
    <nav className={`cats${className ? ` ${className}` : ""}`} aria-label={t.categories}>
      <Link className="chip lift" href="/c/all" aria-pressed={current === "all"}>{lang === "bn" ? "সব" : "All"}</Link>
      {ACTIVE_DEPARTMENTS.map((g) => (
        <Link key={g.slug} className="chip lift" href={`/c/${g.slug}`} aria-pressed={dept === g.slug}>{g[lang]}</Link>
      ))}
      <Link className="chip lift" href="/drops" aria-pressed={current === "drops"}>{t.dropsNav}</Link>
      <Link className="chip lift" href="/deals" aria-pressed={current === "deals"}>{t.deals}</Link>
    </nav>
  );
}
