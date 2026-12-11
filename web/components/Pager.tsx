import Link from "next/link";
import { dict, digits, type Lang } from "@/lib/i18n";

export default function Pager({ lang, page, pages, href }: { lang: Lang; page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const t = dict(lang);
  return (
    <nav className="pager" aria-label={t.page(digits(page, lang), digits(pages, lang))} style={{ margin: "var(--space-sm) var(--gutter) 0" }}>
      {page > 1 ? <Link className="chip lift" href={href(page - 1)} rel="prev">← {t.prev}</Link> : <span />}
      <span className="note">{t.page(digits(page, lang), digits(pages, lang))}</span>
      {page < pages ? <Link className="chip lift" href={href(page + 1)} rel="next">{t.next} →</Link> : <span />}
    </nav>
  );
}
