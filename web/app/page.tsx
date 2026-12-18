import Link from "next/link";
import { Suspense } from "react";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import { getDrops, getShopCount, getShops, getTypeCounts, searchItems } from "@/lib/data";
import SearchBox from "@/components/SearchBox";
import DeptStrip from "@/components/DeptStrip";
import Deck from "@/components/Deck";
import ResultList from "@/components/ResultList";
import TrustStrip from "@/components/TrustStrip";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const query = q.trim();

  const [drops, shops, typeCounts, shopList, res] = await Promise.all([
    query ? Promise.resolve({ items: [], kind: "drops" as const }) : getDrops(8),
    getShopCount(),
    query ? Promise.resolve({}) : getTypeCounts(),
    query ? Promise.resolve([]) : getShops(),
    searchItems({ q: query, multi: !query, sort: query ? "relevance" : "saving", limit: query ? 12 : 6 }),
  ]);

  return (
    <main>
      <section className="intro">
        <h1>{t.h1}</h1>
        <Suspense><SearchBox lang={lang} seed={Math.random()} /></Suspense>
      </section>

      {!query && <DeptStrip lang={lang} counts={typeCounts} />}

      {!query && (
        <Deck
          items={drops.items}
          lang={lang}
          kind={drops.kind}
          title={drops.kind === "drops" ? t.drops : t.dropsNone}
          note={t.across(shops)}
        />
      )}

      <div className="barcode" aria-hidden="true"></div>
      <section aria-labelledby="rtitle" className="reveal in" id="list">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h2 id="rtitle">{query ? t.results(query) : t.all}</h2>
            <p className="note">{query ? t.nResults(digits(res.total.toLocaleString("en-IN"), lang)) : t.multi}</p>
          </div>
        </div>
        <ResultList
          items={res.items}
          lang={lang}
          empty={<><p>{t.none1(query)}</p><p>{t.none2}</p></>}
        />
        {res.total > res.items.length && (
          <ul className="results">
            <li className="more">
              <Link className="chip lift" href={query ? `/search?q=${encodeURIComponent(query)}` : "/c/all?multi=1"}>
                {t.showall(digits(res.total.toLocaleString("en-IN"), lang))}
              </Link>
            </li>
          </ul>
        )}
      </section>

      {!query && <TrustStrip lang={lang} shopCount={shops} sampleShops={shopList.slice(0, 8)} />}
    </main>
  );
}
