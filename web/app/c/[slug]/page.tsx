import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/lang";
import { dict, digits } from "@/lib/i18n";
import {
  BEAUTY_AISLES,
  TYPES,
  departmentOf,
  groupOf,
  isBeautyAisle,
  typesIn,
} from "@/lib/categories";
import { filtersFrom, soldFrom, getFacets, getTypeCounts, searchItems } from "@/lib/data";
import ResultList from "@/components/ResultList";
import Pager from "@/components/Pager";
import CatChips from "@/components/CatChips";
import SubcatStrip from "@/components/SubcatStrip";
import FilterPanel, { listHref, type ListState, type SubNavConfig } from "@/components/FilterPanel";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = groupOf(slug);
  return { title: g ? `${g.en} prices in Bangladesh` : "All products in Bangladesh" };
}

export default async function Category({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const g = groupOf(slug);
  if (!g && slug !== "all") notFound();
  const lang = await getLang();
  const t = dict(lang);

  const rawType = typeof sp.type === "string" ? sp.type : undefined;
  const validType = rawType && TYPES[rawType] && (
    slug === "all" ||
    (slug === "beauty" && isBeautyAisle(TYPES[rawType].group)) ||
    TYPES[rawType].group === slug
  ) ? rawType : undefined;

  const page = Math.max(1, Number(sp.page) || 1);
  const f = filtersFrom(sp);
  const sort = f.sort ?? "price";
  const sold = soldFrom(sp);
  const st: ListState = { ...f, sort, ...sold, type: validType };
  const args = { ...f, sort, ...sold, type: validType, group: g ? slug : undefined };
  const limit = 24;
  const [res, counts, facets] = await Promise.all([
    searchItems({ ...args, page, limit }),
    getTypeCounts(),
    getFacets(args),
  ]);

  const path = `/c/${slug}`;
  const isAisle = isBeautyAisle(slug);
  const isBeautyAny = slug === "beauty" || isAisle;
  const dept = g ? departmentOf(slug) : undefined;
  const title = g ? (validType ? TYPES[validType][lang] : g[lang]) : t.all;

  // Subtypes inside the active slug, sorted by count descending
  const subtypes = g
    ? typesIn(slug)
        .filter((k) => counts[k])
        .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))
    : [];

  // Beauty aisles with counts for two-tier sub-navigation
  const beautyAisleLinks = isBeautyAny
    ? BEAUTY_AISLES.map((a) => ({
        slug: a.slug,
        label: a[lang],
        count: typesIn(a.slug).reduce((s, k) => s + (counts[k] ?? 0), 0),
      })).filter((a) => a.count > 0 || a.slug === slug)
    : [];

  // Sidebar/drawer sub-navigation config
  const subNav: SubNavConfig | undefined = g
    ? isBeautyAny
      ? {
          title: t.typesF,
          allHref: listHref("/c/beauty", { ...st, type: undefined }),
          allLabel: t.allIn(departmentOf("beauty")![lang]),
          allActive: slug === "beauty" && !validType,
          groups: BEAUTY_AISLES.map((a) => {
            const ks = typesIn(a.slug).filter((k) => counts[k]).sort((x, y) => (counts[y] ?? 0) - (counts[x] ?? 0));
            return {
              label: a[lang],
              links: ks.map((k) => ({
                href: listHref(`/c/${a.slug}`, { ...st, type: k }),
                label: TYPES[k][lang],
                count: counts[k],
                active: validType === k || (slug === a.slug && ks.length === 1 && !validType),
              })),
            };
          }).filter((grp) => grp.links.length > 0),
        }
      : subtypes.length > 1
        ? {
            title: t.typesF,
            allHref: listHref(path, { ...st, type: undefined }),
            allLabel: t.allIn(g[lang]),
            allActive: !validType,
            groups: [
              {
                links: subtypes.map((k) => ({
                  href: listHref(path, { ...st, type: k }),
                  label: TYPES[k][lang],
                  count: counts[k],
                  active: validType === k,
                })),
              },
            ],
          }
        : undefined
    : undefined;

  // Compact horizontal subtype chips for non-beauty (or inside a specific beauty aisle)
  const subChips = !isBeautyAny && subtypes.length > 1
    ? subtypes.map((k) => ({
        href: listHref(path, { ...st, type: k }),
        label: TYPES[k][lang],
        count: counts[k],
        active: validType === k,
      }))
    : isAisle && subtypes.length > 1
      ? subtypes.map((k) => ({
          href: listHref(path, { ...st, type: k }),
          label: TYPES[k][lang],
          count: counts[k],
          active: validType === k,
        }))
      : [];

  return (
    <main>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        <span aria-hidden="true">›</span>
        {!g && <span>{t.all}</span>}
        {g && dept && isAisle && (
          <>
            <Link href="/c/beauty">{dept[lang]}</Link>
            <span aria-hidden="true">›</span>
            {validType ? <Link href={path}>{g[lang]}</Link> : <span>{g[lang]}</span>}
          </>
        )}
        {g && !isAisle && (
          validType ? <Link href={path}>{g[lang]}</Link> : <span>{g[lang]}</span>
        )}
        {validType && (
          <>
            <span aria-hidden="true">›</span>
            <span>{TYPES[validType][lang]}</span>
          </>
        )}
      </nav>

      <section id="list" aria-labelledby="rtitle">
        <div className="head" style={{ paddingTop: "var(--space-sm)" }}>
          <div>
            <h1 id="rtitle" style={{ fontSize: "2.25rem" }}>{title}</h1>
            <p className="note">{t.nResults(digits(res.total.toLocaleString("en-IN"), lang))} · {t.bestnote}</p>
          </div>
        </div>

        <CatChips lang={lang} current={slug} className="cat-depts" />

        {isBeautyAny && beautyAisleLinks.length > 0 && (
          <nav className="aisles-strip" aria-label={t.aisles}>
            <Link className="chip small lift" href={listHref("/c/beauty", { ...st, type: undefined })} aria-pressed={slug === "beauty" && !validType}>
              {t.allIn(departmentOf("beauty")![lang])}
            </Link>
            {beautyAisleLinks.map((a) => (
              <Link
                key={a.slug}
                className="chip small lift"
                href={listHref(`/c/${a.slug}`, { ...st, type: undefined })}
                aria-pressed={slug === a.slug && !validType}
              >
                {a.label} <span className="note">{digits(a.count, lang)}</span>
              </Link>
            ))}
          </nav>
        )}

        {subChips.length > 1 && (
          <SubcatStrip
            label={title}
            allHref={listHref(path, { ...st, type: undefined })}
            allLabel={t.allIn(g![lang])}
            allActive={!validType}
            chips={subChips}
            moreLabel={t.moreTypes(digits(Math.max(0, subChips.length - 8), lang))}
            limit={8}
          />
        )}

        <FilterPanel lang={lang} path={path} st={st} facets={facets} defaultSort="price" subNav={subNav}>
          <ResultList items={res.items} lang={lang} empty={<p>{t.none2}</p>} />
          <Pager lang={lang} page={page} pages={Math.ceil(res.total / limit)} href={(p) => listHref(path, st, { page: p })} />
        </FilterPanel>
      </section>
    </main>
  );
}
