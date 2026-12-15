import Link from "next/link";
import Form from "next/form";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import type { Facets, Filters, Sort } from "@/lib/data";
import AutoSubmit from "./AutoSubmit";

export type ListState = Filters & { sort: Sort; multi: boolean; only?: boolean; q?: string; type?: string };

/** Builds a list URL from state plus changes; filters always reset to page 1. */
export function listHref(path: string, st: ListState, change: Partial<ListState> & { page?: number } = {}, defaultSort: Sort = "price") {
  const s = { ...st, ...change };
  const u = new URLSearchParams();
  if (s.q) u.set("q", s.q);
  if (s.type) u.set("type", s.type);
  if (s.sort && s.sort !== defaultSort) u.set("sort", s.sort);
  for (const x of s.shops ?? []) u.append("shop", x);
  if (s.brand) u.set("brand", s.brand);
  if (s.min) u.set("min", String(s.min));
  if (s.max) u.set("max", String(s.max));
  if (s.sale) u.set("sale", "1");
  if (s.stock) u.set("stock", "1");
  if (s.multi) u.set("multi", "1");
  else if (s.only) u.set("only", "1");
  if (change.page && change.page > 1) u.set("page", String(change.page));
  return `${path}${u.size ? "?" + u : ""}`;
}

/**
 * Sort menu, a filter panel and removable chips for the active filters.
 * Plain GET forms and links, so everything works before (or without) JavaScript.
 */
export default function FilterPanel({ lang, path, st, facets, withRelevance, defaultSort }: {
  lang: Lang; path: string; st: ListState; facets: Facets; withRelevance?: boolean; defaultSort: Sort;
}) {
  const t = dict(lang);
  const sorts: [Sort, string][] = [
    ...(withRelevance ? [["relevance", t.sortRelevance] as [Sort, string]] : [["relevance", t.sortPopular] as [Sort, string]]),
    ["price", t.sortPrice], ["price_desc", t.sortPriceDesc], ["unit", t.sortUnit], ["saving", t.sortSaving], ["off", t.sortOff],
  ];
  const href = (c: Partial<ListState>) => listHref(path, st, c, defaultSort);
  const brandName = facets.brands.find((b) => b.key === st.brand)?.name ?? st.brand;
  const chips: [string, string][] = [
    ...(st.shops ?? []).map((s) => [facets.shops.find((x) => x.slug === s)?.name ?? s, href({ shops: st.shops!.filter((x) => x !== s) })] as [string, string]),
    ...(st.brand ? [[brandName!, href({ brand: undefined })] as [string, string]] : []),
    ...(st.min ? [[`≥ ${tk(st.min, lang)}`, href({ min: undefined })] as [string, string]] : []),
    ...(st.max ? [[`≤ ${tk(st.max, lang)}`, href({ max: undefined })] as [string, string]] : []),
    ...(st.sale ? [[t.onSale, href({ sale: false })] as [string, string]] : []),
    ...(st.stock ? [[t.inStock, href({ stock: false })] as [string, string]] : []),
    ...(st.multi ? [[t.multi, href({ multi: false })] as [string, string]] : []),
    ...(st.only ? [[t.onlyOne, href({ only: false })] as [string, string]] : []),
  ];
  const active = chips.length;
  const hidden = (
    <>
      {st.q && <input type="hidden" name="q" value={st.q} />}
      {st.type && <input type="hidden" name="type" value={st.type} />}
    </>
  );

  return (
    <div className="filterbar">
      <div className="toolbar">
        <details className="filters">
          <summary className="chip lift">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            {t.filters}{active ? ` · ${digits(active, lang)}` : ""}
          </summary>
          <Form className="fpanel glass" action={path}>
            {hidden}
            {st.sort !== defaultSort && <input type="hidden" name="sort" value={st.sort} />}
            {facets.shops.length > 1 && (
              <fieldset>
                <legend>{t.shopsF}</legend>
                <div className="fchecks">
                  {facets.shops.map((s) => (
                    <label className="check" key={s.slug}>
                      <input type="checkbox" name="shop" value={s.slug} defaultChecked={st.shops?.includes(s.slug)} />
                      <span>{s.name} <span className="note">{digits(s.n.toLocaleString("en-IN"), lang)}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>{t.brandF}</legend>
              <select name="brand" defaultValue={st.brand ?? ""} aria-label={t.brandF}>
                <option value="">{t.anyBrand}</option>
                {facets.brands.map((b) => (
                  <option key={b.key} value={b.key}>{b.name}{b.n ? ` (${digits(b.n, lang)})` : ""}</option>
                ))}
              </select>
            </fieldset>
            <fieldset>
              <legend>{t.priceF}</legend>
              <div className="frange">
                <input type="number" name="min" inputMode="numeric" min={0} placeholder={t.minP} aria-label={t.minP} defaultValue={st.min ?? ""} />
                <span aria-hidden="true">–</span>
                <input type="number" name="max" inputMode="numeric" min={0} placeholder={t.maxP} aria-label={t.maxP} defaultValue={st.max ?? ""} />
              </div>
            </fieldset>
            <fieldset className="fchecks">
              <label className="check"><input type="checkbox" name="sale" value="1" defaultChecked={st.sale} /><span>{t.onSale}</span></label>
              <label className="check"><input type="checkbox" name="stock" value="1" defaultChecked={st.stock} /><span>{t.inStock}</span></label>
            </fieldset>
            <fieldset>
              <legend>{t.whereSold}</legend>
              <div className="fchecks">
                <label className="check"><input type="radio" name="sold" value="" defaultChecked={!st.multi && !st.only} /><span>{t.anyShops}</span></label>
                <label className="check"><input type="radio" name="sold" value="multi" defaultChecked={st.multi} /><span>{t.multi}</span></label>
                <label className="check"><input type="radio" name="sold" value="only" defaultChecked={st.only} /><span>{t.onlyOne}</span></label>
              </div>
            </fieldset>
            <div className="factions">
              <button className="chip lift primary" type="submit">{t.apply}</button>
              {active > 0 && <Link className="chip lift" href={listHref(path, { sort: st.sort, multi: false, q: st.q, type: st.type }, {}, defaultSort)}>{t.clear}</Link>}
            </div>
          </Form>
        </details>
        <Form action={path} className="sortform">
          {hidden}
          {(st.shops ?? []).map((s) => <input key={s} type="hidden" name="shop" value={s} />)}
          {st.brand && <input type="hidden" name="brand" value={st.brand} />}
          {st.min && <input type="hidden" name="min" value={st.min} />}
          {st.max && <input type="hidden" name="max" value={st.max} />}
          {st.sale && <input type="hidden" name="sale" value="1" />}
          {st.stock && <input type="hidden" name="stock" value="1" />}
          {st.multi && <input type="hidden" name="multi" value="1" />}
          {st.only && <input type="hidden" name="only" value="1" />}
          <label>
            <span className="sr">{t.sort}</span>
            <select name="sort" defaultValue={st.sort} aria-label={t.sort}>
              {sorts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <AutoSubmit />
          <noscript><button className="chip small" type="submit">{t.sort}</button></noscript>
        </Form>
      </div>
      {active > 0 && (
        <div className="fchips">
          {chips.map(([label, h]) => (
            <Link key={label + h} className="chip small lift" href={h} scroll={false} aria-label={t.removeF(label)}>{label} <span aria-hidden="true">×</span></Link>
          ))}
        </div>
      )}
    </div>
  );
}
