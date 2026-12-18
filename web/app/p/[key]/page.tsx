import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/lang";
import { dict, digits, fmtDate, tk } from "@/lib/i18n";
import { getItem, getSimilar } from "@/lib/data";
import { checkDiscount, type DiscountNote } from "@/lib/discount";
import { cleanTitle, itemHref, keyFromParam, sizeLabel } from "@/lib/format";
import { TYPES, departmentOf, groupName, isBeautyAisle, typeName } from "@/lib/categories";
import Pic from "@/components/Pic";
import Morph from "@/components/Morph";
import Compare from "@/components/Compare";
import PhotoZoom from "@/components/PhotoZoom";
import HistoryChart from "@/components/HistoryChart";
import ReportBox from "@/components/ReportBox";
import BudgetBox from "@/components/BudgetBox";
import SaveButton from "@/components/SaveButton";
import ShareButton from "@/components/ShareButton";
import TrackButton from "@/components/TrackButton";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ budget?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = keyFromParam((await params).key);
  const d = key ? await getItem(key) : null;
  if (!d) return { title: "Not found" };
  const name = cleanTitle(d.item.name);
  return {
    title: `${name} price in Bangladesh`,
    description: `${name}: ${d.offers.length} shop${d.offers.length > 1 ? "s" : ""}, from ৳${d.item.bestPrice}. Compare total cost with delivery across Bangladesh.`,
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const raw = (await params).key;
  const key = keyFromParam(raw);
  if (!key) notFound();
  const lang = await getLang();
  const t = dict(lang);
  const d = await getItem(key);
  if (!d) notFound();
  const { item, offers } = d;
  const title = cleanTitle(item.name);
  const budget = Number((await searchParams).budget) || null;
  const similar = await getSimilar(item, budget);
  const today = d.checkedAt ?? new Date().toISOString().slice(0, 10);

  // 30-day low across shops, from the daily best price
  const days = new Map<string, number>();
  for (const h of Object.values(d.history)) for (const x of h) days.set(x.d, Math.min(days.get(x.d) ?? Infinity, x.price));
  const tracked = days.size;
  const cutoff = new Date(today); cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  const last30 = [...days.entries()].filter(([day]) => new Date(day) > cutoff).map(([, v]) => v);
  const low30 = last30.length ? Math.min(...last30) : item.bestPrice;
  const badge =
    tracked >= 7 ? (
      item.bestPrice <= low30 ? <span className="badge">{t.low30}</span> : <span className="badge soft">{t.lowWas(tk(low30, lang))}</span>
    ) : d.firstDay ? (
      <span className="badge soft">{t.tracking(fmtDate(d.firstDay, lang))}</span>
    ) : null;

  // fake-discount notes per listing, mapped for inline shop badges + prominent callout card
  const notes = offers
    .map((o) => ({ o, n: checkDiscount(d.history[o.listingId] ?? [], o.price, o.was, new Date(today)) }))
    .filter((x) => x.n);
  const discountNotes: Record<number, DiscountNote> = Object.fromEntries(notes.map((x) => [x.o.listingId, x.n]));

  const series = offers.map((o) => ({ name: o.shopName, days: (d.history[o.listingId] ?? []).map(({ d, price }) => ({ d, price })) }));
  const size = sizeLabel(item.sizeValue, item.sizeUnit, lang);
  const authorized = d.sellerStatus.filter((s) => s.status === "authorized");
  const importer = d.sellerStatus.filter((s) => s.status === "importer");
  const href = itemHref(item);

  const rawGroup = TYPES[item.ptype]?.group ?? "personal";
  const dept = departmentOf(rawGroup);
  const showAisle = isBeautyAisle(rawGroup);
  const showType = item.ptype !== rawGroup;
  const canShowSimilar = similar.length > 0 || Boolean(budget) || !["skincare", "other", "personal", "men", "baby"].includes(item.ptype);

  return (
    <main className="prod">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">{t.home}</Link>
        {dept && (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`/c/${dept.slug}`}>{dept[lang]}</Link>
          </>
        )}
        {showAisle && (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`/c/${rawGroup}`}>{groupName(rawGroup, lang)}</Link>
          </>
        )}
        {showType && (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`/c/${rawGroup}?type=${item.ptype}`}>{typeName(item.ptype, lang)}</Link>
          </>
        )}
      </nav>

      <div className="prod-top">
        <div className="p-head">
          <PhotoZoom p={{ key: item.key, brand: item.brand, name: title, image: item.image, size }} alt={t.imgAlt(title)} lang={lang} shop={item.bestShopName} />
          <div>
            <h1>{title}</h1>
            <p className="pmeta">
              {[item.brand, size, offers.length === 1 ? t.onlyAt(offers[0].shopName) : t.soldBy(digits(offers.length, lang))].filter(Boolean).join(", ")}
              {" · "}
              <Link href={`/c/${rawGroup}?type=${item.ptype}`}>{typeName(item.ptype, lang)}</Link>
            </p>
            <div className="p-actions">
              <SaveButton lang={lang} item={{ key: item.key, name: title, brand: item.brand, image: item.image, price: item.bestPrice, shop: item.bestShopName, href }} />
              <TrackButton
                lang={lang}
                item={{
                  key: item.key,
                  name: title,
                  brand: item.brand,
                  image: item.image,
                  bestPrice: item.bestPrice,
                  bestShopName: item.bestShopName,
                  anyStock: item.anyStock,
                  low30: tracked >= 7 ? low30 : null,
                  href,
                }}
              />
              <ShareButton title={title} lang={lang} />
            </div>
          </div>
        </div>

        <div className="prod-buy">
          {!item.anyStock && (
            <div className="oos-banner" role="status">
              <p>{t.oosBanner}</p>
              {similar.length > 0 && (
                <a className="chip small primary lift" href="#similar">{t.seeSimilar} ↓</a>
              )}
            </div>
          )}

          <Compare
            offers={offers}
            lang={lang}
            badge={badge}
            sizeValue={item.sizeValue}
            sizeUnit={item.sizeUnit}
            discountNotes={discountNotes}
            hasSimilar={canShowSimilar && similar.length > 0}
          />

          {notes.length > 0 && (
            <div className="fake-card" role="note">
              {notes.map(({ o, n }) => (
                <p key={o.listingId}>
                  <b>
                    {n!.kind === "raised"
                      ? t.fakeRaised(o.shopName, tk(n!.from, lang), tk(n!.to, lang), fmtDate(n!.on, lang))
                      : t.fakeRare(o.shopName, tk(o.was!, lang), digits(n!.days, lang))}
                  </b>
                </p>
              ))}
            </div>
          )}

          <p className="official">
            {authorized.length
              ? authorized.map((s) => t.sellerAuthorized(s.shop, item.brand ?? "")).join(" ")
              : importer.length
              ? importer.map((s) => t.sellerImporter(s.shop)).join(" ")
              : t.sellerUnstated}{" "}
            {d.checkedAt && t.checked(fmtDate(d.checkedAt, lang))}
          </p>
          <ReportBox lang={lang} shops={offers.map((o) => ({ listingId: o.listingId, shopName: o.shopName }))} />
        </div>
      </div>

      <div className="barcode" aria-hidden="true"></div>
      {tracked >= 2 ? (
        <HistoryChart series={series} lang={lang} today={today} />
      ) : (
        <section className="hist reveal">
          <h2>{t.over}</h2>
          <p className="note" style={{ marginTop: "var(--space-xs)" }}>{t.histShort(fmtDate(d.firstDay ?? today, lang))}</p>
        </section>
      )}

      {canShowSimilar && (
        <>
          <div className="head reveal" id="similar">
            <div><h2>{t.similar}</h2><p className="note">{t.similarNote}</p></div>
          </div>
          <div style={{ height: "var(--space-sm)" }} />
          <BudgetBox lang={lang} budget={budget} action={href} />
          {similar.length ? (
            <div className="similar">
              {similar.map((x) => {
                const sName = cleanTitle(x.name);
                return (
                  <Link key={x.key} className="glass lift" href={itemHref(x)}>
                    <Morph id={x.key}><Pic p={{ key: x.key, brand: x.brand, name: sName, image: x.image }} /></Morph>
                    <span className="pname" style={{ fontSize: "0.95rem" }}>{sName}</span>
                    <span className="pmeta"><span className="num">{tk(x.bestPrice, lang)}</span> {t.at(x.bestShopName)}</span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="notice">{budget ? t.budgetNone : "—"}</p>
          )}
        </>
      )}
    </main>
  );
}
