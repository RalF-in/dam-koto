"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import Pic from "./Pic";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { cleanTitle, itemHref, sizeLabel } from "@/lib/format";
import { perUnit, rankOffers, type Offer } from "@/lib/cost";
import {
  deliveryPrefServer,
  deliveryPrefSnapshot,
  subscribeDeliveryPref,
  writeDeliveryPref,
} from "@/lib/prefs";
import { buzz } from "@/lib/saved";
import { trackShopClick } from "@/lib/track";
import { showToast } from "./Toast";

export type CompareItem = {
  key: string;
  name: string;
  brand: string | null;
  image: string | null;
  sizeValue: number | null;
  sizeUnit: string | null;
  anyStock: boolean;
  offers: Offer[];
};

function Seg<T extends string>({ items, value, label, onPick }: { items: [T, string][]; value: T; label: string; onPick: (v: T) => void }) {
  const k = Math.max(0, items.findIndex((i) => i[0] === value));
  return (
    <div className="seg" role="group" aria-label={label} style={{ ["--n" as string]: items.length, ["--k" as string]: k }}>
      <span className="thumb" aria-hidden="true"></span>
      {items.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{l}</button>
      ))}
    </div>
  );
}

/** Interactive side-by-side comparison board with persisted delivery/COD toggle, share, and column remove controls. */
export default function CompareBoard({ items, lang }: { items: CompareItem[]; lang: Lang }) {
  const t = dict(lang);
  const router = useRouter();
  const pref = useSyncExternalStore(subscribeDeliveryPref, deliveryPrefSnapshot, deliveryPrefServer);
  const unitOf = (l: string) => (lang === "bn" ? l.replace("piece", "পিস").replace(/\d+/, (n) => digits(n, "bn")) : l);

  const cols = items.map((item) => {
    const ranked = rankOffers(item.offers, { area: pref.area, pay: pref.pay, qty: 1 });
    const best = ranked[0];
    const pu = perUnit(best.offer.price, item.sizeValue, item.sizeUnit);
    return { item, ranked, best, pu };
  });

  const cheapest = Math.min(...cols.map((c) => c.best.total));
  const dearest = Math.max(...cols.map((c) => c.best.total));

  const removeKey = (k: string) => {
    buzz(6);
    const rest = items.map((x) => x.key).filter((x) => x !== k);
    if (rest.length < 2) router.push("/saved");
    else router.push(`/compare?k=${rest.join(",")}`);
  };

  const share = async () => {
    const url = window.location.href;
    buzz(8);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try { await navigator.share({ title: t.compareTitle, url }); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); } catch {}
    showToast({ message: t.linkCopied });
  };

  return (
    <>
      <div className="cmp-bar glass">
        <div className="ctl">
          <span>{t.deliver}</span>
          <Seg
            items={[["shop", t.noDelB], ["in", t.inD], ["out", t.outD]]}
            value={pref.area}
            label={t.deliver}
            onPick={(area) => writeDeliveryPref({ ...pref, area })}
          />
        </div>
        {pref.area !== "shop" && (
          <div className="ctl">
            <span>{t.pay}</span>
            <Seg
              items={[["cod", t.codB], ["online", t.onB]]}
              value={pref.pay}
              label={t.pay}
              onPick={(pay) => writeDeliveryPref({ ...pref, pay })}
            />
          </div>
        )}
        <button type="button" className="chip small lift" onClick={share}>{t.shareCompare}</button>
      </div>

      <div className="cmp" style={{ ["--cols" as string]: cols.length }}>
        {cols.map(({ item, ranked, best, pu }) => {
          const title = cleanTitle(item.name);
          const win = best.total === cheapest && cols.length > 1;
          const size = sizeLabel(item.sizeValue, item.sizeUnit, lang);
          return (
            <article key={item.key} className={`cmpcol glass${win ? " win" : ""}`}>
              <div className="cmp-top">
                <span className="note">{item.brand ?? ""}</span>
                <button
                  type="button"
                  className="cmp-rm"
                  aria-label={`${t.remove}: ${title}`}
                  onClick={() => removeKey(item.key)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>

              <Link href={itemHref(item)} className="cmphead">
                <Pic p={{ key: item.key, brand: item.brand, name: title, image: item.image, size }} />
                <span className="pname">{title}</span>
              </Link>

              <div className="cmptotal">
                <span className="num">{tk(best.total, lang)}</span>
                <small>
                  {t.at(best.offer.shopName)}
                  {pref.area !== "shop" && ` (${best.fee ? t.plusDel(tk(best.fee, lang)) : t.freeDel})`}
                </small>
                {win && dearest > cheapest && <span className="badge">{t.cheaperBy(tk(dearest - cheapest, lang))}</span>}
              </div>

              <dl className="cmpfacts">
                {pu && <div><dt>{t.perU(unitOf(pu.label))}</dt><dd>{tk(pu.value, lang)}</dd></div>}
                <div>
                  <dt>{t.shopsN(digits(ranked.length, lang))}</dt>
                  <dd>{item.anyStock ? "" : t.outOfStock}</dd>
                </div>
              </dl>

              <ol className="cmpshops">
                {ranked.map((r) => (
                  <li key={r.offer.listingId}>
                    <a href={r.offer.url} target="_blank" rel="noopener nofollow" onClick={() => trackShopClick(r.offer.shop)}>
                      {r.offer.shopName} ↗
                    </a>
                    <span className="num">{tk(r.total, lang)}</span>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>
    </>
  );
}
