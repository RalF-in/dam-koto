"use client";
import { useEffect, useState } from "react";

/** The page background. Visitors pick one in the menu; banknote lines is the default. */
export const BACKGROUNDS = [
  { id: "guilloche", en: "Banknote lines", bn: "নোটের নকশা" },
  { id: "coins", en: "Taka coins", bn: "টাকার কয়েন" },
  { id: "paper", en: "Receipt paper", bn: "রসিদের কাগজ" },
  { id: "plain", en: "Plain paper", bn: "সাধারণ কাগজ" },
] as const;
export type BgId = (typeof BACKGROUNDS)[number]["id"];
export const BG_KEY = "dk-bg";
export const DEFAULT_BG: BgId = "guilloche";

function rng(seed: string) {
  let x = 0;
  for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function rosette(R0: number, rings: number, n: number, amp: number) {
  const out: string[] = [];
  for (let j = 0; j < rings; j++) {
    let d = "";
    for (let i = 0; i <= 360; i += 2) {
      const a = (i / 180) * Math.PI;
      const r = R0 + j * 7 + amp * Math.sin(n * a + j * 0.22) + amp * 0.4 * Math.sin(n * 3 * a - j * 0.1);
      d += (i ? "L" : "M") + (r * Math.cos(a)).toFixed(1) + "," + (r * Math.sin(a)).toFixed(1);
    }
    out.push(d + "Z");
  }
  return out;
}
function band(y: number, k: number) {
  const out: string[] = [];
  for (let j = 0; j < k; j++) {
    let d = "";
    for (let x = 0; x <= 1000; x += 8) d += (x ? "L" : "M") + x + "," + (y + j * 5 + 14 * Math.sin(x / 38 + j * 0.5) * Math.sin(x / 160)).toFixed(1);
    out.push(d);
  }
  return out;
}

function Guilloche() {
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <g transform="translate(860 170)"><g className="ros">{rosette(120, 22, 12, 26).map((d, i) => <path key={i} d={d} />)}</g></g>
      <g transform="translate(120 860)"><g className="ros r2">{rosette(90, 18, 9, 22).map((d, i) => <path key={i} d={d} />)}</g></g>
      <g className="band">{band(470, 8).map((d, i) => <path key={i} d={d} />)}</g>
    </svg>
  );
}

function Coins() {
  const r = rng("coins");
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="cg" cx=".35" cy=".3"><stop offset="0" stopColor="var(--goldhi)" stopOpacity=".55" /><stop offset="1" stopColor="var(--gold)" stopOpacity=".12" /></radialGradient>
      </defs>
      {Array.from({ length: 12 }, (_, i) => {
        const x = r() * 1000, y = r() * 1000, R = 34 + r() * 46, dl = -r() * 40, du = 36 + r() * 30;
        return (
          <g key={i} className="coin" style={{ animationDelay: `${dl.toFixed(1)}s`, animationDuration: `${du.toFixed(0)}s` }}>
            <g transform={`translate(${x.toFixed(0)} ${y.toFixed(0)})`}>
              <circle r={R.toFixed(0)} className="c1" />
              <circle r={(R * 0.84).toFixed(0)} className="c2" />
              <circle r={(R * 0.78).toFixed(0)} className="c2" strokeDasharray="2 3" />
              <text y={(R * 0.3).toFixed(0)} textAnchor="middle" fontSize={(R * 0.9).toFixed(0)} className="ct">৳</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Art({ bg }: { bg: BgId }) {
  switch (bg) {
    case "paper": return <div className="fold"></div>;
    case "coins": return <Coins />;
    case "plain": return null;
    default: return <Guilloche />;
  }
}

export function readBg(): BgId {
  try {
    const v = localStorage.getItem(BG_KEY);
    if (v && BACKGROUNDS.some((b) => b.id === v)) return v as BgId;
  } catch {}
  return DEFAULT_BG;
}
export function setBg(id: BgId) {
  try { localStorage.setItem(BG_KEY, id); } catch {}
  document.documentElement.dataset.bg = id;
  window.dispatchEvent(new CustomEvent("dk-bg", { detail: id }));
}

export default function Backdrop() {
  const [bg, setState] = useState<BgId | null>(null);
  useEffect(() => {
    setState(readBg());
    const on = (e: Event) => setState((e as CustomEvent<BgId>).detail);
    addEventListener("dk-bg", on);
    return () => removeEventListener("dk-bg", on);
  }, []);
  return <div className="bgx" aria-hidden="true">{bg && <Art bg={bg} />}</div>;
}
