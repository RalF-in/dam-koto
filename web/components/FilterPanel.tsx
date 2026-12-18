import Link from "next/link";
import Form from "next/form";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import type { DealSort, DropWindow, Facets, Filters, Sort } from "@/lib/data";
import AutoSubmit from "./AutoSubmit";
import FacetSearchList from "./FacetSearchList";
import FilterDrawer from "./FilterDrawer";

export type AnySort = Sort | DealSort;
export type ListState = Filters & {
  sort: AnySort;
  multi: boolean;
  only?: boolean;
  q?: string;
  type?: string;
  g?: string;
  real?: boolean;
  window?: DropWindow;
};

export type SubNavLink = { href: string; label: string; count?: number; active: boolean };
export type SubNavConfig = {
  title: string;
  allHref: string;
  allLabel: string;
  allActive: boolean;
  groups: { label?: string; links: SubNavLink[] }[];
};

/** Builds a list URL from state plus changes; filters always reset to page 1. */
export function listHref(
  path: string,
  st: ListState,
  change: Partial<ListState> & { page?: number } = {},
  defaultSort: AnySort = "price",
  defaultWindow?: DropWindow,
) {
  const s = { ...st, ...change };
  const u = new URLSearchParams();
  if (s.q) u.set("q", s.q);
  if (s.g) u.set("g", s.g);
  if (s.type) u.set("type", s.type);
  if (s.window && s.window !== defaultWindow) u.set("window", s.window);
  if (s.sort && s.sort !== defaultSort) u.set("sort", s.sort);
  for (const x of s.shops ?? []) u.append("shop", x);
  if (s.brand) u.set("brand", s.brand);
  if (s.min) u.set("min", String(s.min));
  if (s.max) u.set("max", String(s.max));
  if (s.sale) u.set("sale", "1");
  if (s.stock) u.set("stock", "1");
  if (s.real) u.set("real", "1");
  if (s.multi) u.set("multi", "1");
  else if (s.only) u.set("only", "1");
  if (change.page && change.page > 1) u.set("page", String(change.page));
  return `${path}${u.size ? "?" + u : ""}`;
}

/**
 * Responsive filtering & sorting layout:
 * - Desktop: sticky left filter sidebar (with AutoSubmit, searchable shop/brand facets, subtype tree)
 * - Mobile: 1-tap quick-filter pills + native modal drawer
 * - Shared plain GET forms & links so everything works with or without JS.
 */
export default function FilterPanel({
  lang,
  path,
  st,
  facets,
  withRelevance,
  defaultSort,
  defaultWindow,
  mode = "items",
  subNav,
  children,
}: {
  lang: Lang;
  path: string;
  st: ListState;
  facets: Facets;
  withRelevance?: boolean;
  defaultSort: AnySort;
  defaultWindow?: DropWindow;
  mode?: "items" | "deals" | "drops";
  subNav?: SubNavConfig;
  children: React.ReactNode;
}) {
  const t = dict(lang);
  const sorts: [AnySort, string][] = mode === "deals"
    ? [["real", t.sortReal], ["off", t.sortOff], ["price", t.sortPrice], ["price_desc", t.sortPriceDesc]]
    : mode === "drops"
    ? [["drop_pct", t.sortDropPct], ["drop_amt", t.sortDropAmt], ["price", t.sortPrice], ["price_desc", t.sortPriceDesc], ["unit", t.sortUnit]]
    : [
        ...(withRelevance ? [["relevance", t.sortRelevance] as [Sort, string]] : [["relevance", t.sortPopular] as [Sort, string]]),
        ["price", t.sortPrice], ["price_desc", t.sortPriceDesc], ["unit", t.sortUnit], ["saving", t.sortSaving], ["off", t.sortOff],
      ];

  const href = (c: Partial<ListState>) => listHref(path, st, c, defaultSort, defaultWindow);
  const brandName = facets.brands.find((b) => b.key === st.brand)?.name ?? st.brand;
  const chips: [string, string][] = [
    ...(st.shops ?? []).map((s) => [facets.shops.find((x) => x.slug === s)?.name ?? s, href({ shops: st.shops!.filter((x) => x !== s) })] as [string, string]),
    ...(st.brand ? [[brandName!, href({ brand: undefined })] as [string, string]] : []),
    ...(st.min ? [[`≥ ${tk(st.min, lang)}`, href({ min: undefined })] as [string, string]] : []),
    ...(st.max ? [[`≤ ${tk(st.max, lang)}`, href({ max: undefined })] as [string, string]] : []),
    ...(mode === "items" && st.sale ? [[t.onSale, href({ sale: false })] as [string, string]] : []),
    ...(mode === "items" && st.stock ? [[t.inStock, href({ stock: false })] as [string, string]] : []),
    ...((mode === "items" || mode === "drops") && st.multi ? [[t.multi, href({ multi: false })] as [string, string]] : []),
    ...((mode === "items" || mode === "drops") && st.only ? [[t.onlyOne, href({ only: false })] as [string, string]] : []),
    ...(mode === "deals" && st.real ? [[t.hideSuspect, href({ real: false })] as [string, string]] : []),
  ];
  const active = chips.length;
  const clearHref = listHref(path, { sort: st.sort, window: st.window, multi: false, q: st.q, g: st.g, type: st.type }, {}, defaultSort, defaultWindow);

  const hidden = (
    <>
      {st.q && <input type="hidden" name="q" value={st.q} />}
      {st.g && <input type="hidden" name="g" value={st.g} />}
      {st.type && <input type="hidden" name="type" value={st.type} />}
      {st.window && st.window !== defaultWindow && <input type="hidden" name="window" value={st.window} />}
      {st.sort !== defaultSort && <input type="hidden" name="sort" value={st.sort} />}
    </>
  );

  const shopFacetItems = facets.shops.map((s) => ({
    value: s.slug,
    label: s.name,
    count: s.n,
    checked: Boolean(st.shops?.includes(s.slug)),
  }));
  const brandFacetItems = facets.brands.map((b) => ({
    value: b.key,
    label: b.name,
    count: b.n,
    checked: st.brand === b.key,
  }));

  const renderForm = (autoSubmit: boolean) => (
    <div style={{ display: "grid", gap: "var(--space-md)" }}>
      {subNav && subNav.groups.some((g) => g.links.length > 0) && (
        <div className="fgroup">
          <fieldset>
            <legend>{subNav.title}</legend>
            <div className="ftypes-list">
              <Link className="ftype-link" href={subNav.allHref} aria-current={subNav.allActive ? "page" : undefined}>
                <span>{subNav.allLabel}</span>
              </Link>
              {subNav.groups.map((grp, gi) => (
                <div key={grp.label ?? gi} className="ftypes-list">
                  {grp.label && <div className="ftype-group">{grp.label}</div>}
                  {grp.links.map((lk) => (
                    <Link key={lk.href} className="ftype-link" href={lk.href} aria-current={lk.active ? "page" : undefined}>
                      <span>{lk.label}</span>
                      {lk.count != null && <span className="note">{digits(lk.count, lang)}</span>}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      <Form className="fgroup" action={path}>
        {hidden}
        {mode === "items" && (
          <fieldset className="fchecks">
            <label className="check"><input type="checkbox" name="stock" value="1" defaultChecked={st.stock} /><span>{t.inStock}</span></label>
            <label className="check"><input type="checkbox" name="sale" value="1" defaultChecked={st.sale} /><span>{t.onSale}</span></label>
          </fieldset>
        )}
        {(mode === "items" || mode === "drops") ? (
          <fieldset>
            <legend>{t.whereSold}</legend>
            <div className="fchecks">
              <label className="check"><input type="radio" name="sold" value="" defaultChecked={!st.multi && !st.only} /><span>{t.anyShops}</span></label>
              <label className="check"><input type="radio" name="sold" value="multi" defaultChecked={st.multi} /><span>{t.multi}</span></label>
              <label className="check"><input type="radio" name="sold" value="only" defaultChecked={st.only} /><span>{t.onlyOne}</span></label>
            </div>
          </fieldset>
        ) : (
          <fieldset className="fchecks">
            <label className="check"><input type="checkbox" name="real" value="1" defaultChecked={st.real} /><span>{t.hideSuspect}</span></label>
          </fieldset>
        )}

        <fieldset>
          <legend>{t.priceF}</legend>
          <div className="frange">
            <input type="number" name="min" inputMode="numeric" min={0} placeholder={t.minP} aria-label={t.minP} defaultValue={st.min ?? ""} data-nosubmit={autoSubmit ? "1" : undefined} />
            <span aria-hidden="true">–</span>
            <input type="number" name="max" inputMode="numeric" min={0} placeholder={t.maxP} aria-label={t.maxP} defaultValue={st.max ?? ""} data-nosubmit={autoSubmit ? "1" : undefined} />
          </div>
        </fieldset>

        {shopFacetItems.length > 1 && (
          <fieldset>
            <legend>{t.shopsF}</legend>
            <FacetSearchList
              name="shop"
              type="checkbox"
              items={shopFacetItems}
              placeholder={t.searchShops}
              showAllLabel={t.showMoreCount(digits(shopFacetItems.length, lang))}
              showLessLabel={t.showLess}
              limit={7}
            />
          </fieldset>
        )}

        {brandFacetItems.length > 0 && (
          <fieldset>
            <legend>{t.brandF}</legend>
            <FacetSearchList
              name="brand"
              type="radio"
              items={brandFacetItems}
              anyLabel={t.anyBrand}
              placeholder={t.searchBrands}
              showAllLabel={t.showMoreCount(digits(brandFacetItems.length, lang))}
              showLessLabel={t.showLess}
              limit={7}
            />
          </fieldset>
        )}

        <div className="factions">
          <button className="chip small lift primary" type="submit">{t.apply}</button>
          {active > 0 && <Link className="chip small lift" href={clearHref}>{t.clear}</Link>}
        </div>
        {autoSubmit && <AutoSubmit />}
      </Form>
    </div>
  );

  return (
    <div className="browse-shell">
      <aside className="browse-side glass" aria-label={t.filters}>
        {renderForm(true)}
      </aside>
      <div className="browse-main">
        <div className="quickpills">
          <FilterDrawer
            triggerLabel={`${t.filters}${active ? ` · ${digits(active, lang)}` : ""}`}
            title={t.filters}
            closeLabel={t.close}
          >
            {renderForm(false)}
          </FilterDrawer>

          {mode === "items" ? (
            <>
              <Link className="chip small lift qpill-desk-hide" href={href({ stock: !st.stock })} aria-pressed={Boolean(st.stock)} scroll={false}>
                {t.inStock}
              </Link>
              <Link className="chip small lift qpill-desk-hide" href={href({ sale: !st.sale })} aria-pressed={Boolean(st.sale)} scroll={false}>
                {t.onSale}
              </Link>
              <Link className="chip small lift qpill-desk-hide" href={href({ multi: !st.multi, only: false })} aria-pressed={Boolean(st.multi)} scroll={false}>
                {t.multi}
              </Link>
            </>
          ) : mode === "drops" ? (
            <>
              <Link className="chip small lift qpill-desk-hide" href={href({ multi: !st.multi, only: false })} aria-pressed={Boolean(st.multi)} scroll={false}>
                {t.multi}
              </Link>
              <Link className="chip small lift qpill-desk-hide" href={href({ only: !st.only, multi: false })} aria-pressed={Boolean(st.only)} scroll={false}>
                {t.onlyOne}
              </Link>
            </>
          ) : (
            <Link className="chip small lift qpill-desk-hide" href={href({ real: !st.real })} aria-pressed={Boolean(st.real)} scroll={false}>
              {t.hideSuspect}
            </Link>
          )}

          <Form action={path} className="sortform">
            {st.q && <input type="hidden" name="q" value={st.q} />}
            {st.g && <input type="hidden" name="g" value={st.g} />}
            {st.type && <input type="hidden" name="type" value={st.type} />}
            {st.window && st.window !== defaultWindow && <input type="hidden" name="window" value={st.window} />}
            {(st.shops ?? []).map((s) => <input key={s} type="hidden" name="shop" value={s} />)}
            {st.brand && <input type="hidden" name="brand" value={st.brand} />}
            {st.min && <input type="hidden" name="min" value={st.min} />}
            {st.max && <input type="hidden" name="max" value={st.max} />}
            {st.sale && <input type="hidden" name="sale" value="1" />}
            {st.stock && <input type="hidden" name="stock" value="1" />}
            {st.real && <input type="hidden" name="real" value="1" />}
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
          <div className="fchips" style={{ marginTop: "var(--space-xs)" }}>
            {chips.map(([label, h]) => (
              <Link key={label + h} className="chip small lift" href={h} scroll={false} aria-label={t.removeF(label)}>
                {label} <span aria-hidden="true">×</span>
              </Link>
            ))}
            <Link className="chip small lift" href={clearHref} scroll={false}>{t.clear}</Link>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
