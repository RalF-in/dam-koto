import type { Metadata } from "next";
import { Suspense } from "react";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { searchItems, type Sort } from "@/lib/data";
import SearchBox from "@/components/SearchBox";
import ResultList from "@/components/ResultList";
import Pager from "@/components/Pager";
import SortBar from "@/components/SortBar";

export const dynamic = "force-dynamic";
type SP = { q?: string; page?: string; sort?: Sort; multi?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const { q = "" } = await searchParams;
  return { title: q ? `“${q}”` : "Search", robots: { index: false } };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const sort: Sort = (["relevance", "price", "unit", "saving"] as const).includes(sp.sort as Sort) ? (sp.sort as Sort) : "relevance";
  const multi = sp.multi === "1";
  const limit = 24;
  const res = await searchItems({ q, sort, multi, page, limit });
  const href = (o: { page?: number; sort?: Sort; multi?: boolean }) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    const s = o.sort ?? sort;
    if (s !== "relevance") u.set("sort", s);
    if (o.multi ?? multi) u.set("multi", "1");
    if (o.page && o.page > 1) u.set("page", String(o.page));
    return `/search?${u}`;
  };
  return (
    <main>
      <section className="intro">
        <Suspense><SearchBox lang={lang} tries={!q} /></Suspense>
      </section>
      <section id="list" aria-labelledby="rtitle">
        <div className="head" style={{ paddingTop: "var(--space-xl)" }}>
          <div>
            <h2 id="rtitle">{q ? t.results(q) : t.all}</h2>
            <p className="note">{t.nResults(digits(res.total.toLocaleString("en-IN"), lang))}</p>
          </div>
        </div>
        <div style={{ height: "var(--space-md)" }} />
        <SortBar lang={lang} sort={sort} multi={multi} href={(o) => href({ ...o, page: 1 })} withRelevance />
        <ResultList items={res.items} lang={lang} empty={<><p>{t.none1(q)}</p><p>{t.none2}</p></>} />
        <Pager lang={lang} page={page} pages={Math.ceil(res.total / limit)} href={(p) => href({ page: p })} />
      </section>
      <p className="foot">{t.foot}</p>
    </main>
  );
}
