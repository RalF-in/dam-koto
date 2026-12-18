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
    query ? Promise.resolve({ items: [], total: 0, kind: "drops" as const }) : getDrops(10),
    getShopCount(),
    query ? Promise.resolve({}) : getTypeCounts(),
    query ? Promise.resolve([]) : getShops(),
    searchItems({ q: query, multi: !query, sort: query ? "relevance" : "saving", limit: query ? 12 : 6 }),
  ]);

  const deckTitle = drops.kind === "drops" ? t.drops : drops.kind === "drops7" ? t.drops7 : t.dropsNone;
  const deckHref = drops.kind === "deals" ? "/deals" : drops.kind === "drops7" ? "/drops?window=7d" : "/drops";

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
          title={deckTitle}
          note={t.across(shops)}
          total={drops.total}
          seeAllHref={deckHref}
        />
      )}

      <div className="barcode" aria-hidden="true"></div>
      <section aria-labelledby="rtitle" className="reveal in" id="list">
        <div className="head" style={{ paddingTop: "var(--space-md)" }}>
          <div>
            <h2 id="rtitle">{query ? t.results(query) : t.compareHome}</h2>
            <p className="note">{query ? t.nResults(digits(res.total.toLocaleString("en-IN"), lang)) : t.multi}</p>
          </div>
        </div>
        <ResultList
          items={res.items}
          lang={lang}
          empty={<><p>{t.none1(query)}</p><p>{t.none2}</p></>}
        />
        {query ? (
          res.total > res.items.length && (
            <ul className="results">
              <li className="more">
                <Link className="chip lift" href={`/search?q=${encodeURIComponent(query)}`}>
                  {t.showall(digits(res.total.toLocaleString("en-IN"), lang))}
                </Link>
              </li>
            </ul>
          )
        ) : (
          <ul className="results">
            <li className="more more-links">
              {res.total > res.items.length && (
                <Link className="chip lift" href="/c/all?multi=1">
                  {t.showCompared(digits(res.total.toLocaleString("en-IN"), lang))}
                </Link>
              )}
              <Link className="chip lift" href="/c/all">
                {t.browseAll} →
              </Link>
            </li>
          </ul>
        )}
      </section>

      {!query && <TrustStrip lang={lang} shopCount={shops} sampleShops={shopList.slice(0, 8)} />}
    </main>
  );
}
