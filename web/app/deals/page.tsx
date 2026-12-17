import type { Metadata } from "next";
import Link from "next/link";
import { getLang } from "@/lib/lang";
import { dict, digits, tk } from "@/lib/i18n";
import { getDeals } from "@/lib/data";
import { ACTIVE_GROUPS } from "@/lib/categories";
import { itemHref } from "@/lib/format";
import Pic from "@/components/Pic";
import Morph from "@/components/Morph";
import Pager from "@/components/Pager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Real discounts in Bangladesh" };

export default async function Deals({ searchParams }: { searchParams: Promise<{ g?: string; page?: string }> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const group = ACTIVE_GROUPS.some((g) => g.slug === sp.g) ? sp.g : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const limit = 30;
  const { deals, total, verifiedFrom } = await getDeals({ group, page, limit });
  const href = (o: { g?: string | null; page?: number }) => {
    const u = new URLSearchParams();
    const g = o.g === null ? undefined : o.g ?? group; if (g) u.set("g", g);
    if (o.page && o.page > 1) u.set("page", String(o.page));
    return `/deals${u.size ? "?" + u : ""}`;
  };
  return (
    <main>
      <section aria-labelledby="dtitle" id="list">
        <div className="head" style={{ paddingTop: "var(--space-lg)" }}>
          <div>
            <h2 id="dtitle" style={{ fontSize: "2.25rem" }}>{t.dealsTitle}</h2>
            <p className="note" style={{ maxWidth: "46ch" }}>{t.dealsNote}</p>
            {verifiedFrom < 7 && (
              <p className="note" style={{ maxWidth: "46ch", marginTop: "var(--space-xs)" }}>
                {lang === "bn"
                  ? "আমরা মাত্র দাম দেখা শুরু করেছি। এক সপ্তাহের ইতিহাস জমা হওয়ার আগ পর্যন্ত এখানে দোকানের দাবি করা ছাড়ই দেখানো হচ্ছে।"
                  : "We have only just started watching these prices. Until we have a week of history, the savings shown are the ones the shops claim."}
              </p>
            )}
          </div>
        </div>
        <nav className="cats" aria-label={t.categories}>
          <Link className="chip lift" href={href({ g: null })} aria-pressed={!group}>{lang === "bn" ? "সব" : "All"}</Link>
          {ACTIVE_GROUPS.map((g) => (
            <Link key={g.slug} className="chip lift" href={href({ g: g.slug })} aria-pressed={group === g.slug}>{g[lang]}</Link>
          ))}
        </nav>
        <ul className="results">
          {deals.map((x, i) => (
            <li className="result" key={x.listingId}>
              <Link href={itemHref(x)} className="lift" style={{ ["--i" as string]: Math.min(i, 12) }}>
                <Morph id={x.key}><Pic p={{ key: x.key, brand: x.brand, name: x.name, image: x.image }} /></Morph>
                <span>
                  <span className="pname">{x.name}</span>
                  <span className="deal-meta">
                    <span>{x.shopName}</span>
                    {x.real != null ? <span>{t.real(tk(x.real, lang))}</span> : <span>{t.claimed(tk(x.claimed, lang))}</span>}
                    {x.real != null && x.real < x.claimed && <span>{t.claimed(tk(x.claimed, lang))}</span>}
                    {x.suspect && <span className="flag">{t.suspect}</span>}
                  </span>
                </span>
                <span className="pprice drawn">
                  <b>{tk(x.price, lang)}</b>
                  <span className="was">{tk(x.was, lang)}</span>
                </span>
              </Link>
            </li>
          ))}
          {!deals.length && <li className="empty"><p>{t.none2}</p></li>}
        </ul>
        <Pager lang={lang} page={page} pages={Math.ceil(total / limit)} href={(p) => href({ page: p })} />
        <p className="notice">{digits(total.toLocaleString("en-IN"), lang)}</p>
      </section>
      <p className="foot">{t.foot}</p>
    </main>
  );
}
