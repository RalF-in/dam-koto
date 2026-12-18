import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict, digits, tk } from "@/lib/i18n";
import { DEAL_SORTS, filtersFrom, getDeals, getDealsFacets, type DealSort } from "@/lib/data";
import { ACTIVE_DEPARTMENTS, departmentOfSlug, groupOf } from "@/lib/categories";
import { cleanTitle, itemHref } from "@/lib/format";
import Pic from "@/components/Pic";
import Morph from "@/components/Morph";
import Pager from "@/components/Pager";
import QuickSave from "@/components/QuickSave";
import FilterPanel, { listHref, type ListState } from "@/components/FilterPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Real discounts in Bangladesh" };

type SP = Record<string, string | string[] | undefined>;

export default async function Deals({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);

  const rawG = typeof sp.g === "string" ? sp.g : undefined;
  const group = rawG && groupOf(rawG) ? rawG : undefined;
  const activeDept = group ? departmentOfSlug(group) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const f = filtersFrom(sp);
  const rawSort = typeof sp.sort === "string" ? (sp.sort as DealSort) : undefined;
  const sort: DealSort = rawSort && DEAL_SORTS.includes(rawSort) ? rawSort : "real";
  const hideSuspect = sp.real === "1";

  const st: ListState = {
    shops: f.shops,
    brand: f.brand,
    min: f.min,
    max: f.max,
    sort,
    multi: false,
    g: group,
    real: hideSuspect,
  };

  const limit = 30;
  const args = { group, shops: f.shops, brand: f.brand, min: f.min, max: f.max, hideSuspect, sort, page, limit };
  const [{ deals, total, verifiedFrom }, facets] = await Promise.all([
    getDeals(args),
    getDealsFacets(args),
  ]);

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.deals}</span>
      </nav>
      <section aria-labelledby="dtitle" id="list">
        <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
          <div>
            <h1 id="dtitle" style={{ fontSize: "2.25rem" }}>{t.dealsTitle}</h1>
            <p className="note" style={{ maxWidth: "52ch" }}>{t.dealsNote}</p>
            {verifiedFrom < 7 && (
              <p className="note" style={{ maxWidth: "52ch", marginTop: "var(--space-xs)" }}>
                {lang === "bn"
                  ? "আমরা মাত্র দাম দেখা শুরু করেছি। এক সপ্তাহের ইতিহাস জমা হওয়ার আগ পর্যন্ত এখানে দোকানের দাবি করা ছাড়ই দেখানো হচ্ছে।"
                  : "We have only just started watching these prices. Until we have a week of history, the savings shown are the ones the shops claim."}
              </p>
            )}
          </div>
        </div>
        <nav className="cats" aria-label={t.categories}>
          <Link className="chip lift" href={listHref("/deals", st, { g: undefined }, "real")} aria-pressed={!group}>
            {lang === "bn" ? "সব" : "All"}
          </Link>
          {ACTIVE_DEPARTMENTS.map((g) => (
            <Link key={g.slug} className="chip lift" href={listHref("/deals", st, { g: g.slug }, "real")} aria-pressed={activeDept === g.slug}>
              {g[lang]}
            </Link>
          ))}
        </nav>

        <FilterPanel lang={lang} path="/deals" st={st} facets={facets} defaultSort="real" mode="deals">
          <ul className="results">
            {deals.map((x, i) => {
              const title = cleanTitle(x.name);
              const pctOff = x.was > x.price ? Math.round(((x.was - x.price) * 100) / x.was) : 0;
              const href = itemHref(x);
              return (
                <li className="result" key={x.listingId}>
                  <div className="res-item lift" style={{ ["--i" as string]: Math.min(i, 12) }}>
                    <Link href={href} className="res-link">
                      <Morph id={x.key}><Pic p={{ key: x.key, brand: x.brand, name: title, image: x.image }} /></Morph>
                      <span className="res-body">
                        <span className="pname">{title}</span>
                        <span className="deal-meta">
                          <span>{x.shopName}</span>
                          {x.real != null ? <span>{t.real(tk(x.real, lang))}</span> : <span>{t.claimed(tk(x.claimed, lang))}</span>}
                          {x.real != null && x.real < x.claimed && <span>{t.claimed(tk(x.claimed, lang))}</span>}
                          {x.suspect && <span className="inflated-pill">{t.inflatedBadge}</span>}
                        </span>
                      </span>
                      <span className="pprice drawn">
                        <b>{tk(x.price, lang)}</b>
                        <span className="pwas">
                          <s>{tk(x.was, lang)}</s>
                          {pctOff >= 3 && <em className="offpill">{t.offPct(digits(pctOff, lang))}</em>}
                        </span>
                      </span>
                    </Link>
                    <QuickSave
                      lang={lang}
                      item={{ key: x.key, name: title, brand: x.brand, image: x.image, price: x.bestPrice, shop: x.bestShopName, href }}
                    />
                  </div>
                </li>
              );
            })}
            {!deals.length && <li className="empty"><p>{t.none2}</p></li>}
          </ul>
          <Pager lang={lang} page={page} pages={Math.ceil(total / limit)} href={(p) => listHref("/deals", st, { page: p }, "real")} />
          <p className="notice">{t.nResults(digits(total.toLocaleString("en-IN"), lang))}</p>
        </FilterPanel>
      </section>
    </main>
  );
}
