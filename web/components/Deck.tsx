"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Pic from "./Pic";
import Flap from "./Flap";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { cleanTitle, itemHref } from "@/lib/format";
import type { Item } from "@/lib/data";

/**
 * Horizontal "Dropped today" showcase with a smooth continuous marquee loop.
 * Pauses automatically on hover, focus, drag/touch, arrow clicks, or reduced-motion settings,
 * plus an explicit Pause/Play toggle in the header controls.
 */
export default function Deck({
  items,
  lang,
  kind,
  title,
  note,
  total,
  seeAllHref,
}: {
  items: Item[];
  lang: Lang;
  kind: "drops" | "drops7" | "deals";
  title: string;
  note: string;
  total?: number;
  seeAllHref?: string;
}) {
  const t = dict(lang);
  const deck = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [drawn, setDrawn] = useState<Set<string>>(new Set());
  const [paused, setPaused] = useState(false);

  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const dragRef = useRef(false);
  const pausedRef = useRef(false);
  const cooldownUntil = useRef(0);
  const tween = useRef<{ total: number; applied: number; elapsed: number; duration: number } | null>(null);
  const carry = useRef(0);

  const canLoop = items.length >= 2;
  const { base, track } = useMemo(() => {
    if (!canLoop) return { base: items, track: items };
    const b: Item[] = [];
    while (b.length < 8) b.push(...items);
    return { base: b, track: [...b, ...b] };
  }, [items, canLoop]);

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const stepPx = useCallback(() => {
    const d = deck.current;
    if (!d) return 312;
    const c0 = d.children[0] as HTMLElement | undefined;
    const c1 = d.children[1] as HTMLElement | undefined;
    if (c0 && c1) return c1.offsetLeft - c0.offsetLeft;
    return (c0?.offsetWidth ?? 300) + 12;
  }, []);

  const period = useCallback(() => {
    const d = deck.current;
    if (!d || !canLoop) return 0;
    const first = d.children[0] as HTMLElement | undefined;
    const twin = d.children[base.length] as HTMLElement | undefined;
    if (first && twin) return twin.offsetLeft - first.offsetLeft;
    return d.scrollWidth / 2;
  }, [canLoop, base.length]);

  const onScroll = useCallback(() => {
    const d = deck.current;
    if (!d) return;
    const per = period();
    if (canLoop && !tween.current && per > 0 && d.scrollLeft >= per) {
      d.scrollLeft -= per;
    }
    const wrapped = canLoop && per > 0 ? ((d.scrollLeft % per) + per) % per : d.scrollLeft;
    setAt(Math.round(wrapped / stepPx()));
  }, [canLoop, period, stepPx]);

  const by = (n: number) => {
    const d = deck.current;
    if (!d) return;
    const now = performance.now();
    cooldownUntil.current = now + 1300;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delta = n * stepPx();
    if (!canLoop) {
      d.scrollBy({ left: delta, behavior: reduce ? "auto" : "smooth" });
      return;
    }
    if (reduce) {
      tween.current = null;
      const per = period();
      let next = d.scrollLeft + delta;
      if (per > 0) next = ((next % per) + per) % per;
      d.scrollLeft = next;
      return;
    }
    const rem = tween.current ? tween.current.total - tween.current.applied : 0;
    tween.current = { total: rem + delta, applied: 0, elapsed: 0, duration: 360 };
  };

  useEffect(() => {
    const d = deck.current;
    if (!d) return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) {
        const k = (e.target as HTMLElement).dataset.key!;
        setDrawn((s) => (s.has(k) ? s : new Set(s).add(k)));
        io.unobserve(e.target);
      }
    }, { root: d, threshold: 0.35 });
    [...d.children].forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [track]);

  useEffect(() => {
    if (!canLoop) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const d = deck.current;
      const tw = tween.current;

      if (d && tw) {
        tw.elapsed += dt;
        const p = Math.min(1, tw.elapsed / tw.duration);
        const ease = 1 - Math.pow(1 - p, 3);
        const targetApplied = Math.round(tw.total * ease);
        const move = targetApplied - tw.applied;
        if (move !== 0) {
          const per = period();
          let next = d.scrollLeft + move;
          if (per > 0) next = ((next % per) + per) % per;
          d.scrollLeft = next;
          tw.applied = targetApplied;
        }
        if (p >= 1) tween.current = null;
      } else {
        const blocked =
          pausedRef.current ||
          hoverRef.current ||
          focusRef.current ||
          dragRef.current ||
          document.hidden ||
          now < cooldownUntil.current ||
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          document.documentElement.classList.contains("still-pref");

        if (d && !blocked) {
          carry.current += (dt * 34) / 1000;
          const whole = Math.trunc(carry.current);
          if (whole >= 1) {
            const per = period();
            let next = d.scrollLeft + whole;
            if (per > 0 && next >= per) next -= per;
            d.scrollLeft = next;
            carry.current -= whole;
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [canLoop, period]);

  if (!items.length) return null;
  const countStr = total != null && total > 0 ? digits(total.toLocaleString("en-IN"), lang) : null;
  const seeAllLabel = countStr ? (kind === "deals" ? t.seeAllDeals(countStr) : t.seeAllDrops(countStr)) : null;

  return (
    <section aria-labelledby="dropsh" className="reveal">
      <div className="head">
        <div><h2 id="dropsh">{title}</h2><p className="note">{note}</p></div>
        <div className="arrows">
          {seeAllHref && seeAllLabel && (
            <Link className="chip small lift" href={seeAllHref}>{seeAllLabel} →</Link>
          )}
          {canLoop && (
            <button
              className="arrow lift deck-toggle"
              type="button"
              aria-pressed={paused}
              aria-label={paused ? t.play : t.pause}
              title={paused ? t.play : t.pause}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              )}
            </button>
          )}
          <button className="arrow lift" type="button" aria-label={t.prev} disabled={!canLoop && at <= 0} onClick={() => by(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button className="arrow lift" type="button" aria-label={t.next} disabled={!canLoop && at >= items.length - 1} onClick={() => by(1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <div
        className={`deck${canLoop ? " deck-loop" : ""}`}
        ref={deck}
        tabIndex={0}
        aria-label={t.deck}
        onScroll={() => requestAnimationFrame(onScroll)}
        onPointerEnter={() => { hoverRef.current = true; }}
        onPointerLeave={() => { hoverRef.current = false; dragRef.current = false; }}
        onPointerDown={() => { dragRef.current = true; tween.current = null; }}
        onPointerUp={() => { dragRef.current = false; }}
        onPointerCancel={() => { dragRef.current = false; }}
        onTouchStart={() => { dragRef.current = true; tween.current = null; }}
        onTouchEnd={() => { dragRef.current = false; }}
        onFocus={() => { focusRef.current = true; }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusRef.current = false; }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { by(1); e.preventDefault(); }
          if (e.key === "ArrowLeft") { by(-1); e.preventDefault(); }
        }}
      >
        {track.map((it, idx) => {
          const isClone = canLoop && idx >= items.length;
          const name = cleanTitle(it.name);
          const was =
            kind === "drops" ? it.bestPrice + (it.dropAmt ?? 0) :
            kind === "drops7" ? it.bestPrice + (it.drop7Amt ?? 0) :
            it.bestWas ?? it.bestPrice + (it.saving ?? 0);
          const off = was - it.bestPrice;
          return (
            <Link
              key={`${it.key}-${idx}`}
              data-key={it.key}
              className={`card glass stitch lift${drawn.has(it.key) ? " drawn" : ""}`}
              href={itemHref(it)}
              tabIndex={isClone ? -1 : undefined}
              aria-hidden={isClone || undefined}
              aria-label={isClone ? undefined : `${name}, ${tk(it.bestPrice, lang)}`}
            >
              <Pic p={{ key: it.key, brand: it.brand, name, image: it.image }} />
              <span><span className="brand">{it.brand}</span><br /><span className="name">{name}</span></span>
              <span className="now"><Flap value={it.bestPrice} lang={lang} /><span className="was">{tk(was, lang)}</span></span>
              <span className="less">
                {kind === "drops"
                  ? t.less(tk(off, lang), it.bestShopName)
                  : kind === "drops7"
                  ? t.lessWeek(tk(off, lang), it.bestShopName)
                  : t.saveLabel(tk(off, lang), it.bestShopName)}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
