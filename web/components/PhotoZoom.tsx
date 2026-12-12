"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Pic, { type PicData } from "./Pic";
import Morph from "./Morph";
import { dict, type Lang } from "@/lib/i18n";

type View = { s: number; x: number; y: number };
const MAX = 5;

/**
 * The product photo; a tap opens it full screen. In the viewer: pinch or wheel to zoom,
 * double-tap to toggle 2.5x at that point, drag to pan, swipe down or Escape to close.
 */
export default function PhotoZoom({ p, lang, alt, shop }: { p: PicData; lang: Lang; alt: string; shop?: string }) {
  const t = dict(lang);
  const dlg = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<View>({ s: 1, x: 0, y: 0 });
  const [dragY, setDragY] = useState(0);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ v: View; d: number; mx: number; my: number; y0: number } | null>(null);
  const lastTap = useRef(0);

  const clamp = useCallback((n: View): View => {
    const r = stage.current?.getBoundingClientRect();
    const s = Math.min(MAX, Math.max(1, n.s));
    if (!r || s === 1) return { s: 1, x: 0, y: 0 };
    const mx = (r.width * (s - 1)) / 2, my = (r.height * (s - 1)) / 2;
    return { s, x: Math.max(-mx, Math.min(mx, n.x)), y: Math.max(-my, Math.min(my, n.y)) };
  }, []);

  // zoom by factor k around a screen point
  const zoomAt = useCallback((k: number, cx: number, cy: number, from: View) => {
    const r = stage.current!.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    const s = Math.min(MAX, Math.max(1, from.s * k));
    const f = s / from.s;
    return clamp({ s, x: px - (px - from.x) * f, y: py - (py - from.y) * f });
  }, [clamp]);

  const open = () => {
    setV({ s: 1, x: 0, y: 0 });
    setDragY(0);
    dlg.current?.showModal();
    try { navigator.vibrate?.(8); } catch {}
  };
  const close = () => dlg.current?.close();

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const onClose = () => { pts.current.clear(); start.current = null; };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, []);

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...pts.current.values()];
    if (ps.length === 2) {
      start.current = { v, d: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), mx: (ps[0].x + ps[1].x) / 2, my: (ps[0].y + ps[1].y) / 2, y0: 0 };
    } else if (ps.length === 1) {
      start.current = { v, d: 0, mx: e.clientX, my: e.clientY, y0: e.clientY };
      const now = Date.now();
      if (now - lastTap.current < 280) {
        setV(v.s > 1.05 ? { s: 1, x: 0, y: 0 } : zoomAt(2.5, e.clientX, e.clientY, v));
        lastTap.current = 0;
        start.current = null;
      } else lastTap.current = now;
    }
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId) || !start.current) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...pts.current.values()];
    const st = start.current;
    if (ps.length >= 2 && st.d) {
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      const z = zoomAt(d / st.d, st.mx, st.my, st.v);
      setV(clamp({ ...z, x: z.x + (mx - st.mx), y: z.y + (my - st.my) }));
    } else if (ps.length === 1) {
      if (st.v.s > 1) setV(clamp({ s: st.v.s, x: st.v.x + e.clientX - st.mx, y: st.v.y + e.clientY - st.my }));
      else setDragY(Math.max(0, e.clientY - st.y0)); // swipe down to close
    }
  };
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size === 0) {
      if (dragY > 110) close();
      setDragY(0);
      start.current = null;
    } else if (pts.current.size === 1) {
      const [q] = [...pts.current.values()];
      start.current = { v, d: 0, mx: q.x, my: q.y, y0: q.y };
    }
  };
  const wheel = (e: React.WheelEvent) => setV(zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY, v));

  if (!p.image) return <Morph id={p.key}><Pic p={p} alt={alt} eager /></Morph>;
  return (
    <>
      <button type="button" className="zoomable" onClick={open} aria-label={`${t.enlarge}: ${alt}`} aria-haspopup="dialog">
        <Morph id={p.key}><Pic p={p} alt={alt} eager /></Morph>
        <span className="zoomhint" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4M11 8v6M8 11h6" /></svg>
        </span>
      </button>
      <dialog ref={dlg} className="lightbox" aria-label={alt} onClick={(e) => { if (e.target === dlg.current) close(); }}>
        <div
          ref={stage}
          className="lb-stage"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}
          style={{ opacity: 1 - Math.min(dragY / 400, 0.6) }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.image} alt={alt} draggable={false} referrerPolicy="no-referrer"
            style={{ transform: `translate3d(${v.x}px, ${v.y + dragY}px, 0) scale(${v.s})`, transition: pts.current.size ? "none" : undefined }}
          />
        </div>
        <div className="lb-bar">
          <span className="note">{shop ? t.fromShop(shop) : ""} · {t.zoomHint}</span>
          <button type="button" className="icon lift" onClick={close} aria-label={t.closePhoto} autoFocus>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      </dialog>
    </>
  );
}
