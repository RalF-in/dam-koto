"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Pic from "./Pic";
import Flap from "./Flap";
import { dict, tk, type Lang } from "@/lib/i18n";
import { cleanTitle, itemHref } from "@/lib/format";
import type { Item } from "@/lib/data";

export default function Deck({ items, lang, kind, title, note }: { items: Item[]; lang: Lang; kind: "drops" | "deals"; title: string; note: string }) {
  const t = dict(lang);
  const deck = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState<Set<string>>(new Set());
  const reduce = typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const step = () => (deck.current?.children[0] as HTMLElement | undefined)?.offsetWidth ?? 300;
  const onScroll = useCallback(() => {
    const d = deck.current;
    if (d) setAt(Math.round(d.scrollLeft / (step() + 12)));
  }, []);
  const by = (n: number) => deck.current?.scrollBy({ left: n * (step() + 12), behavior: reduce ? "auto" : "smooth" });

  useEffect(() => {
    const d = deck.current;
    if (!d) return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) {
        const k = (e.target as HTMLElement).dataset.key!;
        setDrawn((s) => new Set(s).add(k));
        io.unobserve(e.target);
      }
    }, { root: d, threshold: 0.5 });
    [...d.children].forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [items]);

  if (!items.length) return null;
  return (
    <section aria-labelledby="dropsh" className="reveal">
      <div className="head">
        <div><h2 id="dropsh">{title}</h2><p className="note">{note}</p></div>
        <div className="arrows">
          <button className="arrow lift" type="button" aria-label={t.prev} disabled={at <= 0} onClick={() => by(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button className="arrow lift" type="button" aria-label={t.next} disabled={at >= items.length - 1} onClick={() => by(1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <div
        className="deck" ref={deck} tabIndex={0} aria-label={t.deck}
        onScroll={() => requestAnimationFrame(onScroll)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") { by(1); e.preventDefault(); } if (e.key === "ArrowLeft") { by(-1); e.preventDefault(); } }}
      >
        {items.map((it) => {
          const name = cleanTitle(it.name);
          const was = kind === "drops" ? it.bestPrice + (it.dropAmt ?? 0) : it.bestWas ?? it.bestPrice + (it.saving ?? 0);
          const off = was - it.bestPrice;
          return (
            <Link key={it.key} data-key={it.key} className={`card glass stitch lift${drawn.has(it.key) ? " drawn" : ""}`} href={itemHref(it)}
              aria-label={`${name}, ${tk(it.bestPrice, lang)}`}>
              <Pic p={{ key: it.key, brand: it.brand, name, image: it.image }} />
              <span><span className="brand">{it.brand}</span><br /><span className="name">{name}</span></span>
              <span className="now"><Flap value={it.bestPrice} lang={lang} /><span className="was">{tk(was, lang)}</span></span>
              <span className="less">
                {kind === "drops" ? t.less(tk(off, lang), it.bestShopName) : t.saveLabel(tk(off, lang), it.bestShopName)}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
