"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import Pic from "./Pic";
import { removeSaved, savedServer, savedSnapshot, subscribeSaved, buzz } from "@/lib/saved";
import { dict, digits, tk, type Lang } from "@/lib/i18n";

/** The saved list: tick two or more, then open them side by side. */
export default function SavedList({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const list = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer);
  const [picked, setPicked] = useState<string[] | null>(null);
  const sel = (picked ?? list.slice(0, 2).map((x) => x.key)).filter((k) => list.some((x) => x.key === k));
  if (!list.length) return <p className="notice">{t.savedEmpty}</p>;
  const flip = (k: string) => { buzz(6); setPicked(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k].slice(-20)); };
  return (
    <>
      <ul className="results saved">
        {list.map((s) => (
          <li className="result" key={s.key}>
            <label className="pickbox">
              <input type="checkbox" checked={sel.includes(s.key)} onChange={() => flip(s.key)} aria-label={`${t.compare}: ${s.name}`} />
            </label>
            <Link href={s.href} className="lift">
              <Pic p={{ key: s.key, brand: s.brand, name: s.name, image: s.image }} />
              <span><span className="pname">{s.name}</span><br /><span className="pmeta">{s.brand}</span></span>
              <span className="pprice"><b>{tk(s.price, lang)}</b><small>{t.at(s.shop)}</small></span>
            </Link>
            <button type="button" className="icon lift rm" aria-label={`${t.remove}: ${s.name}`} onClick={() => { buzz(6); removeSaved(s.key); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </li>
        ))}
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
