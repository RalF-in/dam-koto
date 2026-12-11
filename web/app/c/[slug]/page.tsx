import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { TYPES, groupOf, typesIn } from "@/lib/categories";
import { getTypeCounts, searchItems, type Sort } from "@/lib/data";
import ResultList from "@/components/ResultList";
import Pager from "@/components/Pager";
import SortBar from "@/components/SortBar";
import CatChips from "@/components/CatChips";

export const dynamic = "force-dynamic";
type SP = { type?: string; page?: string; sort?: Sort; multi?: string };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = groupOf(slug);
  return { title: g ? `${g.en} prices in Dhaka` : "All products" };
}

export default async function Category({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const g = groupOf(slug);
  if (!g && slug !== "all") notFound();
  const lang = await getLang();
  const t = dict(lang);
  const type = sp.type && TYPES[sp.type]?.group === slug ? sp.type : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort: Sort = (["price", "unit", "saving"] as const).includes(sp.sort as "price") ? (sp.sort as Sort) : "price";
  const multi = sp.multi === "1";
  const limit = 24;
  const [res, counts] = await Promise.all([
    searchItems({ group: g ? slug : undefined, type, sort, multi, page, limit }),
    getTypeCounts(),
  ]);
  const href = (o: { page?: number; sort?: Sort; multi?: boolean; type?: string | null }) => {
    const u = new URLSearchParams();
    const ty = o.type === null ? undefined : o.type ?? type; if (ty) u.set("type", ty);
    const s = o.sort ?? sort; if (s !== "price") u.set("sort", s);
    if (o.multi ?? multi) u.set("multi", "1");
    if (o.page && o.page > 1) u.set("page", String(o.page));
    return `/c/${slug}${u.size ? "?" + u : ""}`;
  };
  const title = g ? (type ? TYPES[type][lang] : g[lang]) : t.all;
  const subtypes = g ? typesIn(slug).filter((k) => counts[k]) : [];
  return (
    <main>
      <section id="list" aria-labelledby="rtitle">
        <div className="head" style={{ paddingTop: "var(--space-lg)" }}>
          <div>
            <h2 id="rtitle" style={{ fontSize: "2.25rem" }}>{title}</h2>
            <p className="note">{t.nResults(digits(res.total.toLocaleString("en-IN"), lang))} · {t.bestnote}</p>
          </div>
        </div>
        <CatChips lang={lang} current={slug} />
        {subtypes.length > 1 && (
          <nav className="subcats" aria-label={title}>
            <Link className="chip small lift" href={href({ type: null, page: 1 })} aria-pressed={!type}>{t.allIn(g![lang])}</Link>
            {subtypes.map((k) => (
              <Link key={k} className="chip small lift" href={href({ type: k, page: 1 })} aria-pressed={type === k}>
                {TYPES[k][lang]} <span className="note" style={{ marginLeft: 6 }}>{digits(counts[k], lang)}</span>
              </Link>
            ))}
          </nav>
        )}
        <SortBar lang={lang} sort={sort} multi={multi} href={(o) => href({ ...o, page: 1 })} />
        <ResultList items={res.items} lang={lang} empty={<p>{t.none2}</p>} />
        <Pager lang={lang} page={page} pages={Math.ceil(res.total / limit)} href={(p) => href({ page: p })} />
      </section>
      <p className="foot">{t.foot}</p>
    </main>
  );
}
