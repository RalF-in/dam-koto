import Link from "next/link";
import { ACTIVE_GROUPS } from "@/lib/categories";
import { dict, type Lang } from "@/lib/i18n";

export default function CatChips({ lang, current }: { lang: Lang; current?: string }) {
  const t = dict(lang);
  return (
    <nav className="cats" aria-label={t.categories}>
      <Link className="chip lift" href="/c/all" aria-pressed={current === "all"}>{lang === "bn" ? "সব" : "All"}</Link>
      {ACTIVE_GROUPS.map((g) => (
        <Link key={g.slug} className="chip lift" href={`/c/${g.slug}`} aria-pressed={current === g.slug}>{g[lang]}</Link>
      ))}
      <Link className="chip lift" href="/deals" aria-pressed={current === "deals"}>{t.deals}</Link>
    </nav>
  );
}
