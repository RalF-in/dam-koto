import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { TYPES, groupOf, typesIn } from "@/lib/categories";
import { filtersFrom, soldFrom, getFacets, getTypeCounts, searchItems } from "@/lib/data";
import ResultList from "@/components/ResultList";
import Pager from "@/components/Pager";
import CatChips from "@/components/CatChips";
import FilterPanel, { listHref, type ListState } from "@/components/FilterPanel";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;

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
  const rawType = typeof sp.type === "string" ? sp.type : undefined;
  const type = rawType && TYPES[rawType]?.group === slug ? rawType : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const f = filtersFrom(sp);
  const st: ListState = { ...f, sort: f.sort ?? "price", ...soldFrom(sp), type };
  const args = { ...st, group: g ? slug : undefined };
  const limit = 24;
  const [res, counts, facets] = await Promise.all([searchItems({ ...args, page, limit }), getTypeCounts(), getFacets(args)]);
  const path = `/c/${slug}`;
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
            <Link className="chip small lift" href={listHref(path, { ...st, type: undefined })} aria-pressed={!type}>{t.allIn(g![lang])}</Link>
            {subtypes.map((k) => (
              <Link key={k} className="chip small lift" href={listHref(path, { ...st, type: k })} aria-pressed={type === k}>
                {TYPES[k][lang]} <span className="note" style={{ marginLeft: 6 }}>{digits(counts[k], lang)}</span>
              </Link>
            ))}
          </nav>
        )}
        <FilterPanel lang={lang} path={path} st={st} facets={facets} defaultSort="price" />
        <ResultList items={res.items} lang={lang} empty={<p>{t.none2}</p>} />
        <Pager lang={lang} page={page} pages={Math.ceil(res.total / limit)} href={(p) => listHref(path, st, { page: p })} />
      </section>
      <p className="foot">{t.foot}</p>
    </main>
  );
}
