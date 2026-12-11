"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { dict, fmtDate, tk, type Lang } from "@/lib/i18n";

export type Series = { name: string; days: { d: string; price: number }[] };
const LINE = ["var(--color-ink)", "var(--color-line-2)", "var(--color-line-3)", "var(--color-muted)"];

/** Daily price per shop, forward-filled across days we have no check for. Drag or use arrow keys to read a day. */
export default function HistoryChart({ series, lang, today }: { series: Series[]; lang: Lang; today: string }) {
  const t = dict(lang);
  const [range, setRange] = useState<30 | 90>(30);
  const svg = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(360);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth) || 360));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { dates, rows } = useMemo(() => {
    const end = new Date(today + "T00:00:00Z");
    const dates: string[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const x = new Date(end); x.setUTCDate(x.getUTCDate() - i);
      dates.push(x.toISOString().slice(0, 10));
    }
    const rows = series.map((s) => {
      const byDay = new Map(s.days.map((d) => [d.d, d.price]));
      const before = s.days.filter((d) => d.d < dates[0]).at(-1)?.price ?? null;
      let last: number | null = before;
      return dates.map((d) => { if (byDay.has(d)) last = byDay.get(d)!; return last; });
    });
    return { dates, rows };
  }, [series, range, today]);

  const H = 180, pad = { l: 4, r: 4, t: 10, b: 22 };
  const all = rows.flat().filter((v): v is number => v != null);
  const mn = Math.min(...all) * 0.97, mx = Math.max(...all) * 1.02 || 1;
  const X = (i: number) => pad.l + (i / Math.max(range - 1, 1)) * (w - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - (v - mn) / (mx - mn || 1)) * (H - pad.t - pad.b);
  const best = dates.map((_, i) => {
    const vs = rows.map((r) => r[i]).filter((v): v is number => v != null);
    return vs.length ? Math.min(...vs) : null;
  });
  const lowV = Math.min(...best.filter((v): v is number => v != null));
  const lowI = best.lastIndexOf(lowV);
  const cur = at ?? range - 1;
  const path = (r: (number | null)[]) => {
    let d = "", pen = false;
    r.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const idx = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return Math.max(0, Math.min(range - 1, Math.round(((e.clientX - r.left - pad.l) / (r.width - pad.l - pad.r)) * (range - 1))));
  };

  return (
    <section className="hist reveal">
      <div className="hist-top">
        <div><h2>{t.over}</h2><p className="note">{t.drag}</p></div>
        <div className="seg" role="group" aria-label={t.range} style={{ ["--n" as string]: 2, ["--k" as string]: range === 30 ? 0 : 1 }}>
          <span className="thumb" aria-hidden="true"></span>
          <button type="button" aria-pressed={range === 30} onClick={() => { setRange(30); setAt(null); }}>{t.d30}</button>
          <button type="button" aria-pressed={range === 90} onClick={() => { setRange(90); setAt(null); }}>{t.d90}</button>
        </div>
      </div>
      <div className="readout" aria-live="polite">
        <span className="d">{cur === range - 1 ? t.today : fmtDate(dates[cur], lang)}{cur === lowI ? t.lowest : ""}</span>
        {series.map((s, j) => (
          <span key={s.name}><i className="key" style={{ background: LINE[j % LINE.length] }}></i>{s.name} <b>{rows[j][cur] != null ? tk(rows[j][cur]!, lang) : "–"}</b></span>
        ))}
      </div>
      <svg
        ref={svg} className="chart" role="img" aria-label={t.chartLabel} viewBox={`0 0 ${w} ${H}`} tabIndex={0}
        onPointerMove={(e) => setAt(idx(e))} onPointerDown={(e) => setAt(idx(e))} onPointerLeave={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") { setAt(Math.max(0, cur - 1)); e.preventDefault(); }
          if (e.key === "ArrowRight") { setAt(Math.min(range - 1, cur + 1)); e.preventDefault(); }
        }}
      >
        {[mn + (mx - mn) * 0.25, mn + (mx - mn) * 0.75].map((v) => (
          <g key={v}>
            <line className="grid" x1={0} x2={w} y1={Y(v)} y2={Y(v)} />
            <text x={w - 4} y={Y(v) - 5} textAnchor="end">{tk(v, lang)}</text>
          </g>
        ))}
        {rows.map((r, j) => <path key={j} className="l" style={{ stroke: LINE[j % LINE.length] }} d={path(r)} />)}
        <text x={2} y={H - 5}>{fmtDate(dates[0], lang)}</text>
        <text x={w - 2} y={H - 5} textAnchor="end">{t.today}</text>
        {Number.isFinite(lowV) && <circle className="low" r={5} cx={X(lowI)} cy={Y(lowV)} />}
        <line className="cursor" y1={pad.t} y2={H - pad.b} x1={X(cur)} x2={X(cur)} />
      </svg>
    </section>
  );
}
