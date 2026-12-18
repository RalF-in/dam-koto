"use client";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Flap from "./Flap";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { nearestFreeDelivery, perUnit, rankOffers, type Offer, type Opts } from "@/lib/cost";
import type { DiscountNote } from "@/lib/discount";
import {
  deliveryPrefServer,
  deliveryPrefSnapshot,
  subscribeDeliveryPref,
  writeDeliveryPref,
} from "@/lib/prefs";
import { trackShopClick } from "@/lib/track";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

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

/**
 * The receipt slip (with primary shop CTA), persisted delivery/payment/quantity controls,
 * and hanging shop tags that re-rank by total cost.
 */
export default function Compare({
  offers,
  lang,
  badge,
  sizeValue,
  sizeUnit,
  discountNotes = {},
  hasSimilar = false,
}: {
  offers: Offer[];
  lang: Lang;
  badge: React.ReactNode;
  sizeValue: number | null;
  sizeUnit: string | null;
  discountNotes?: Record<number, DiscountNote>;
  hasSimilar?: boolean;
}) {
  const t = dict(lang);
  const pref = useSyncExternalStore(subscribeDeliveryPref, deliveryPrefSnapshot, deliveryPrefServer);
  const [qty, setQty] = useState(1);
  const opt: Opts = { area: pref.area, pay: pref.pay, qty };
  const ranked = rankOffers(offers, opt);
  const win = ranked[0];
  const race = useRef<HTMLOListElement>(null);
  const [rowH, setRowH] = useState(96);
  const lastWin = useRef<string>("");
  const slip = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = slip.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const [stampKey, setStampKey] = useState(0);

  // rows are absolutely positioned; re-measure whenever delivery options, offers, or text size change
  useIso(() => {
    const measure = () => {
      const rows = [...(race.current?.children ?? [])] as HTMLElement[];
      if (rows.length) setRowH(Math.max(...rows.map((r) => r.offsetHeight)) + 12);
    };
    measure();
    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    if (race.current) ro.observe(race.current);
    addEventListener("dk-resize", measure);
    document.fonts?.ready.then(measure);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("dk-resize", measure); };
  }, [offers, pref.area, pref.pay, qty]);

  useEffect(() => {
    if (lastWin.current && lastWin.current !== win.offer.shop) {
      setStampKey((k) => k + 1);
      try { navigator.vibrate?.(12); } catch {}
    }
    lastWin.current = win.offer.shop;
  }, [win.offer.shop]);

  const near = nearestFreeDelivery(offers, opt);
  const pu = perUnit(win.offer.price, sizeValue, sizeUnit);
  const unitLabel = (l: string) => (lang === "bn" ? l.replace("piece", "পিস").replace(/\d+/, (n) => digits(n, "bn")) : l);
  const anyEstimate = offers.some((o) => !o.delivery.verified);
  const multi = offers.length > 1;
  const winFlagged = Boolean(discountNotes[win.offer.listingId]);

  return (
    <>
      <div className="slipwrap reveal" ref={slip}>
        <div className="verdict glass slip">
          <div style={{ flexBasis: "100%" }} className="lead">
            <span>{multi ? t.cheapest : t.onlyAtShop(win.offer.shopName)}</span>
            <span>{t.receipt}</span>
          </div>
          <div><Flap value={win.total} lang={lang} /></div>
          <div className="who">
            <b>{win.offer.shopName}</b>
            {opt.area === "shop" ? t.noDel : opt.pay === "cod" ? t.cod : t.online}
          </div>
          <a className="chip primary lift receipt-cta" href={win.offer.url} target="_blank" rel="noopener nofollow" onClick={() => trackShopClick(win.offer.shop)}>
            {t.buyAt(win.offer.shopName)} ↗
          </a>
          <div className="badges">
            {badge}
            {winFlagged && <span className="badge warn">{t.inflatedBadge}</span>}
            {!multi && hasSimilar && (
              <a className="badge soft" href="#similar" style={{ textDecoration: "none" }}>
                {t.jumpSimilar} ↓
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="calc-bar glass">
        <div className="calc-row">
          <div className="ctl">
            <span>{t.deliver}</span>
            <Seg
              items={[["shop", t.noDelB], ["in", t.inD], ["out", t.outD]]}
              value={pref.area}
              label={t.deliver}
              onPick={(area) => writeDeliveryPref({ ...pref, area })}
            />
          </div>
        </div>
        <div className="calc-sub">
          {pref.area !== "shop" && (
            <div className="ctl calc-pay">
              <span>{t.pay}</span>
              <Seg
                items={[["cod", t.codB], ["online", t.onB]]}
                value={pref.pay}
                label={t.pay}
                onPick={(pay) => writeDeliveryPref({ ...pref, pay })}
              />
            </div>
          )}
          <div className="ctl calc-qty">
            <span>{t.howmany}</span>
            <div className="step">
              <button className="lift" type="button" aria-label={t.fewer} disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <output>{digits(qty, lang)}</output>
              <button className="lift" type="button" aria-label={t.more} disabled={qty >= 5} onClick={() => setQty((q) => Math.min(5, q + 1))}>+</button>
            </div>
          </div>
        </div>
        {near && <p className="calc-hint">{t.freeHint(tk(near.more, lang), near.shopName)}</p>}
      </div>

      <ol className="race" ref={race} aria-label={t.ranked} style={{ ["--row-h" as string]: rowH + "px", height: Math.max(rowH * offers.length - 12, 84) }}>
        {offers.map((o) => {
          const i = ranked.findIndex((r) => r.offer.listingId === o.listingId);
          const r = ranked[i];
          const isWin = i === 0;
          const flagged = Boolean(discountNotes[o.listingId]);
          const fees = [
            r.fee ? t.plusDel(tk(r.fee, lang)) : t.freeDel,
            r.codFee ? t.plusCod(tk(r.codFee, lang)) : "",
          ].filter(Boolean).join(" + ");
          return (
            <li key={o.listingId} className={`row${isWin ? " win" : ""}`} style={{ ["--rank" as string]: i }} aria-posinset={i + 1}>
              {isWin && multi && <span key={stampKey} className="stamp" aria-hidden="true">{t.best}</span>}
              <div className="tag">
                <span className="hole" aria-hidden="true"></span>
                <div className="who2">
                  <div className="shop">
                    <span>{o.shopName}</span>
                    {flagged && <span className="inflated-pill">{t.inflatedBadge}</span>}
                  </div>
                  <div className="math">
                    {tk(o.price, lang)}{qty > 1 ? ` × ${digits(qty, lang)}` : ""}{pref.area === "shop" ? "" : ` + ${fees}`}
                  </div>
                  {!o.inStock && <div className="oos">{t.outOfStock}</div>}
                  {r.codUnavailable && <div className="oos">{t.codUnavailable}</div>}
                </div>
                <div className="tot">
                  <span>
                    <Flap value={r.total} lang={lang} />
                    <small>
                      {isWin && multi ? t.saves(tk(ranked.at(-1)!.total - r.total, lang)) : isWin ? t.only : `+${tk(r.total - win.total, lang)}`}
                    </small>
                  </span>
                  <a className="go-btn lift" href={o.url} target="_blank" rel="noopener nofollow" aria-label={t.open(o.shopName)} onClick={() => trackShopClick(o.shop)}>
                    {t.visitShop} ↗
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <dl className="facts reveal">
        {pu && (
          <div><dt>{t.per(unitLabel(pu.label))}</dt><dd>{tk(pu.value, lang)}</dd></div>
        )}
        {pref.area !== "shop" && (
          <div>
            <dt>{t.delCounted}</dt>
            <dd>
              {tk(win.fee, lang)}{" "}
              <small>
                {win.fee ? (pref.area === "in" ? t.toD : t.toOut) : win.offer.delivery.freeOver ? t.freeOver(tk(win.offer.delivery.freeOver, lang)) : t.freeDel}
              </small>
            </dd>
          </div>
        )}
      </dl>

      <div className={`dealbar glass${stuck ? " show" : ""}`} aria-hidden={!stuck} inert={!stuck}>
        <span className="dl">
          <small>{t.bestNow}</small>
          <b>{win.offer.shopName}</b>
        </span>
        <span className="dt num">{tk(win.total, lang)}</span>
        <a className="chip primary lift dealbar-cta" href={win.offer.url} target="_blank" rel="noopener nofollow" onClick={() => { trackShopClick(win.offer.shop); try { navigator.vibrate?.(8); } catch {} }}>
          <span>{t.buyAt(win.offer.shopName)} ↗</span>
        </a>
      </div>
      {anyEstimate && pref.area !== "shop" && <p className="official" style={{ marginTop: "var(--space-xs)" }}>{t.feeEstimate}</p>}
    </>
  );
}
