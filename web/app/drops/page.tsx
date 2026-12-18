import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict, digits, tk } from "@/lib/i18n";
import { ACTIVE_DEPARTMENTS, departmentOfSlug, groupOf } from "@/lib/categories";
import {
  filtersFrom,
  getDropCounts,
  getFacets,
  searchItems,
  soldFrom,
  type DropWindow,
} from "@/lib/data";
import { cleanTitle, itemHref } from "@/lib/format";
import Pic from "@/components/Pic";
import Morph from "@/components/Morph";
import Pager from "@/components/Pager";
import QuickSave from "@/components/QuickSave";
import FilterPanel, { listHref, type ListState } from "@/components/FilterPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Price drops in Bangladesh" };

type SP = Record<string, string | string[] | undefined>;

export default async function DropsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const counts = await getDropCounts();
  const rawWin = typeof sp.window === "string" ? sp.window : undefined;
  const defaultWin: DropWindow = counts.today > 0 ? "today" : counts.d7 > 0 ? "7d" : "low30";
  const win: DropWindow = rawWin === "today" || rawWin === "7d" || rawWin === "low30" ? rawWin : defaultWin;

  const rawG = typeof sp.g === "string" ? sp.g : undefined;
  const group = rawG && groupOf(rawG) ? rawG : undefined;
  const activeDept = group ? departmentOfSlug(group) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const f = filtersFrom(sp);
  const sort = f.sort ?? "drop_pct";
  const sold = soldFrom(sp);
  const st: ListState = {
    ...f,
    sort,
    ...sold,
    window: win,
    g: group,
  };
  const args = { ...f, sort, ...sold, group, dropWindow: win };
  const limit = 24;
  const [res, facets] = await Promise.all([searchItems({ ...args, page, limit }), getFacets(args)]);

  const windows: [DropWindow, string, number][] = [
    ["today", t.winToday, counts.today],
    ["7d", t.win7d, counts.d7],
    ["low30", t.winLow30, counts.low30],
  ];
  const note = win === "today" ? t.dropsNoteToday : win === "7d" ? t.dropsNote7d : t.dropsNoteLow30;

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        <span>{t.dropsTitle}</span>
      </nav>
      <section aria-labelledby="drtitle" id="list">
        <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
          <div>
            <h1 id="drtitle" style={{ fontSize: "2.25rem" }}>{t.dropsTitle}</h1>
            <p className="note" style={{ maxWidth: "52ch" }}>
              {note} · {t.nResults(digits(res.total.toLocaleString("en-IN"), lang))}
            </p>
          </div>
        </div>

        <nav className="cats drop-tabs" aria-label={t.dropsTitle}>
          {windows.map(([w, label, cnt]) => (
            <Link
              key={w}
              className="chip lift"
              href={listHref("/drops", st, { window: w }, "drop_pct", defaultWin)}
              aria-pressed={win === w}
              aria-current={win === w ? "page" : undefined}
            >
              {label} <span className="tab-count">{digits(cnt.toLocaleString("en-IN"), lang)}</span>
            </Link>
          ))}
        </nav>

        <nav className="subcats" aria-label={t.categories}>
          <Link
            className="chip small lift"
            href={listHref("/drops", st, { g: undefined }, "drop_pct", defaultWin)}
            aria-pressed={!group}
          >
            {lang === "bn" ? "সব" : "All"}
          </Link>
          {ACTIVE_DEPARTMENTS.map((g) => (
            <Link
              key={g.slug}
              className="chip small lift"
              href={listHref("/drops", st, { g: g.slug }, "drop_pct", defaultWin)}
              aria-pressed={activeDept === g.slug}
            >
              {g[lang]}
            </Link>
          ))}
        </nav>

        <FilterPanel lang={lang} path="/drops" st={st} facets={facets} defaultSort="drop_pct" defaultWindow={defaultWin} mode="drops">
          <ul className="results">
            {res.items.map((x, i) => {
              const title = cleanTitle(x.name);
              const amt = win === "today" ? x.dropAmt : win === "7d" ? x.drop7Amt : x.drop30Amt;
              const pct = win === "today" ? x.dropPct : win === "7d" ? x.drop7Pct : x.drop30Pct;
              const was = amt && amt > 0 ? x.bestPrice + amt : null;
              const href = itemHref(x);
              return (
                <li className="result" key={x.key}>
                  <div className="res-item lift" style={{ ["--i" as string]: Math.min(i, 12) }}>
                    <Link href={href} className="res-link">
                      <Morph id={x.key}><Pic p={{ key: x.key, brand: x.brand, name: title, image: x.image }} /></Morph>
                      <span className="res-body">
                        <span className="pname">{title}</span>
                        <span className="deal-meta">
                          <span>{x.bestShopName}</span>
                          {amt != null && amt > 0 && (
                            <span className="drop-badge">
                              {pct != null && pct > 0
                                ? t.dropLess(tk(amt, lang), digits(String(pct), lang))
                                : t.dropLessAmt(tk(amt, lang))}
                            </span>
                          )}
                          {x.isLow30 && win !== "low30" && <span className="drop-badge low">{t.low30}</span>}
                          {x.shopCount > 1 && <span>{t.shops(x.shopCount).replace(/\d+/, (n) => digits(n, lang))}</span>}
                        </span>
                      </span>
                      <span className="pprice drawn">
                        <b>{tk(x.bestPrice, lang)}</b>
                        {was != null && <span className="pwas"><s>{tk(was, lang)}</s></span>}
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
            {!res.items.length && <li className="empty"><p>{t.dropsEmpty}</p></li>}
          </ul>
          <Pager
            lang={lang}
            page={page}
            pages={Math.ceil(res.total / limit)}
            href={(p) => listHref("/drops", st, { page: p }, "drop_pct", defaultWin)}
          />
          <p className="notice">{t.nResults(digits(res.total.toLocaleString("en-IN"), lang))}</p>
        </FilterPanel>
      </section>
    </main>
  );
}
