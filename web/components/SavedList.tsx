"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import Pic from "./Pic";
import { removeSaved, savedServer, savedSnapshot, subscribeSaved, buzz } from "@/lib/saved";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { cleanTitle } from "@/lib/format";

type LiveInfo = {
  price: number;
  was: number | null;
  shop: string;
  shops: number;
  anyStock: boolean;
  href: string;
};

/** The saved list: refreshes live prices from /api/items, tick two or more to compare side by side. */
export default function SavedList({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const list = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [live, setLive] = useState<Record<string, LiveInfo>>({});

  const keyStr = list.map((x) => x.key).join(",");
  useEffect(() => {
    if (!keyStr) return;
    const ac = new AbortController();
    fetch(`/api/items?k=${encodeURIComponent(keyStr)}`, { signal: ac.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.items) setLive(j.items); })
      .catch(() => {});
    return () => ac.abort();
  }, [keyStr]);

  const sel = (picked ?? list.slice(0, 2).map((x) => x.key)).filter((k) => list.some((x) => x.key === k));
  if (!list.length) return <p className="notice">{t.savedEmpty}</p>;
  const flip = (k: string) => { buzz(6); setPicked(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k].slice(-20)); };

  return (
    <>
      <ul className="results saved">
        {list.map((s) => {
          const title = cleanTitle(s.name);
          const cur = live[s.key];
          const price = cur?.price ?? s.price;
          const shop = cur?.shop ?? s.shop;
          const href = cur?.href ?? s.href;
          const diff = cur ? cur.price - s.price : 0;

          return (
            <li className="result" key={s.key}>
              <label className="pickbox">
                <input type="checkbox" checked={sel.includes(s.key)} onChange={() => flip(s.key)} aria-label={`${t.compare}: ${title}`} />
              </label>
              <Link href={href} className="res-link lift">
                <Pic p={{ key: s.key, brand: s.brand, name: title, image: s.image }} />
                <span className="res-body">
                  <span className="pname">{title}</span>
                  <span className="pmeta">
                    {s.brand}
                    {cur && !cur.anyStock && <span className="stock"> · {t.outOfStock}</span>}
                  </span>
                  {diff !== 0 && (
                    <span className="res-submeta">
                      <span className={`live-diff${diff > 0 ? " up" : ""}`}>
                        {diff < 0 ? t.priceDropped(tk(Math.abs(diff), lang)) : t.priceUp(tk(diff, lang))}
                      </span>
                    </span>
                  )}
                </span>
                <span className="pprice">
                  <b>{tk(price, lang)}</b>
                  <small>{t.at(shop)}</small>
                </span>
              </Link>
              <button type="button" className="icon lift rm" aria-label={`${t.remove}: ${title}`} onClick={() => { buzz(6); removeSaved(s.key); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="comparebar">
        {sel.length >= 2 ? (
          <Link className="chip primary lift" href={`/compare?k=${sel.join(",")}`} onClick={() => buzz(12)}>{t.compareN(digits(sel.length, lang))} →</Link>
        ) : (
          <span className="note">{t.savedNote}</span>
        )}
      </div>
    </>
  );
}
