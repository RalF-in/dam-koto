import type { Metadata } from "next";
import { Suspense } from "react";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { filtersFrom, soldFrom, getFacets, searchItems } from "@/lib/data";
import SearchBox from "@/components/SearchBox";
import ResultList from "@/components/ResultList";
import Pager from "@/components/Pager";
import FilterPanel, { listHref, type ListState } from "@/components/FilterPanel";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const q = String((await searchParams).q ?? "");
  return { title: q ? `“${q}”` : "Search", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const q = String(sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const f = filtersFrom(sp);
  const sort = f.sort ?? "relevance";
  const sold = soldFrom(sp);
  const st: ListState = { ...f, sort, ...sold, q };
  const args = { ...f, sort, ...sold, q };
  const limit = 24;
  const [res, facets] = await Promise.all([searchItems({ ...args, page, limit }), getFacets(args)]);

  return (
    <main>
      <section className="intro" style={{ paddingTop: "var(--space-md)" }}>
        <Suspense><SearchBox lang={lang} tries={!q} seed={Math.random()} /></Suspense>
      </section>
      <section id="list" aria-labelledby="rtitle">
        <div className="head" style={{ paddingTop: "var(--space-lg)" }}>
          <div>
            <h1 id="rtitle" style={{ fontSize: "2.125rem" }}>{q ? t.results(q) : t.all}</h1>
            <p className="note">{t.nResults(digits(res.total.toLocaleString("en-IN"), lang))}</p>
          </div>
        </div>
        <FilterPanel lang={lang} path="/search" st={st} facets={facets} withRelevance defaultSort="relevance">
          <ResultList items={res.items} lang={lang} empty={<><p>{t.none1(q)}</p><p>{t.none2}</p></>} />
          <Pager lang={lang} page={page} pages={Math.ceil(res.total / limit)} href={(p) => listHref("/search", st, { page: p }, "relevance")} />
        </FilterPanel>
      </section>
    </main>
  );
}
