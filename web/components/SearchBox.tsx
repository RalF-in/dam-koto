"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import Pic from "./Pic";
import { dict, digits, tk, type Lang } from "@/lib/i18n";
import { cleanTitle } from "@/lib/format";

// Multi-category misspelled or Bangla queries the search understands (each is in lib/search.ts SYNONYMS)
export const TRIES = [
  "sunscrin", "ফেসওয়াশ", "lipstik", "ল্যাপটপ", "hedfon", "ghori", "পাঞ্জাবি", "shampu", "siram", "মধু",
  "সানস্ক্রিন", "সিম্পল", "ক্যাসিও", "sari", "চাল", "ফার্নিচার", "moistarizer", "laptap", "শ্যাম্পু", "perfum",
];

/** Three hints picked by a seeded shuffle, so the server and the browser render the same three. */
export function pickTries(seed: number, n = 3): string[] {
  let x = (Math.floor(seed * 2 ** 31) | 0) || 1;
  const rnd = () => ((x = (Math.imul(x ^ (x >>> 15), 2246822519) + 1013904223) | 0) >>> 0) / 2 ** 32;
  const a = [...TRIES];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
const TRIES_FOR_MS = 3 * 60 * 1000;
export type Sug = { key: string; name: string; brand: string | null; image: string | null; price: number; shop: string; shops: number; href: string };

/**
 * Search as you type.
 * - `hero` (Home & /search): live suggestion dropdown; on /search updates ?q= inline, on Home navigates cleanly to /search on submit.
 * - `bar` (desktop header): compact pill with live suggestion dropdown.
 * - `overlay` (mobile search dialog): inline suggestions inside the dialog with autofocus and multi-category tries.
 */
export default function SearchBox({
  lang,
  tries = true,
  seed = 0,
  variant = "hero",
  autoFocus = false,
  onNavigate,
}: {
  lang: Lang;
  tries?: boolean;
  seed?: number;
  variant?: "hero" | "bar" | "overlay";
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const t = dict(lang);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const initialQ = variant === "hero" ? (params.get("q") ?? "") : "";
  const [value, setValue] = useState(initialQ);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [sug, setSug] = useState<{ q: string; items: Sug[]; total: number }>({ q: "", items: [], total: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const abort = useRef<AbortController>(undefined);
  const lid = useId();
  const qid = useId();
  const syncRoute = variant === "hero" && path === "/search";
  const [triesGone, setTriesGone] = useState(false);

  useEffect(() => {
    if (variant === "hero") setValue(params.get("q") ?? "");
  }, [params, variant]);

  // the "typos are fine" hint: a small x hides it for good, and it fades by itself once the
  // visitor has spent a few minutes on the site (time counted across visits)
  useEffect(() => {
    if (!tries || variant !== "hero") return;
    const KEY = "dk-tries-ms";
    const id = setInterval(() => {
      if (document.hidden) return;
      try {
        const ms = +(localStorage.getItem(KEY) || 0) + 15000;
        localStorage.setItem(KEY, String(ms));
        if (ms >= TRIES_FOR_MS) hideTries();
      } catch {}
    }, 15000);
    return () => clearInterval(id);
  }, [tries, variant]);

  const hideTries = () => {
    setTriesGone(true);
    try { localStorage.setItem("dk-tries-off", "1"); } catch {}
    setTimeout(() => document.documentElement.classList.add("tries-off"), 400);
  };

  useEffect(() => {
    if (syncRoute) document.getElementById("list")?.classList.toggle("pending", pending);
  }, [pending, syncRoute]);

  useEffect(() => {
    if (variant === "overlay") return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [variant]);

  const fetchSug = async (q: string) => {
    abort.current?.abort();
    if (q.trim().length < 2) { setSug({ q, items: [], total: 0 }); return; }
    const ac = new AbortController();
    abort.current = ac;
    try {
      const r = await fetch(`/api/suggest?q=${encodeURIComponent(q.trim())}`, { signal: ac.signal });
      if (!r.ok) return;
      const j = await r.json();
      setSug({ q, items: j.items ?? [], total: j.total ?? 0 });
      setActive(-1);
    } catch {}
  };

  const go = (q: string, delay = 260) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      fetchSug(q);
      if (!syncRoute) return;
      const u = new URLSearchParams(params.toString());
      if (q.trim()) u.set("q", q.trim()); else u.delete("q");
      u.delete("page");
      start(() => router.replace(`${path}${u.size ? "?" + u : ""}`, { scroll: false }));
    }, delay);
  };

  const demo = (s: string) => {
    input.current?.focus();
    setOpen(true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(s); go(s, 0); return; }
    let i = 0;
    const typ = () => {
      i++;
      setValue(s.slice(0, i));
      if (i < [...s].length) setTimeout(typ, 45);
      else go(s, 0);
    };
    setValue("");
    typ();
  };

  const navigate = (href: string) => {
    setOpen(false);
    input.current?.blur();
    onNavigate?.();
    start(() => router.push(href));
  };

  const pick = (s: Sug) => navigate(s.href);

  const show = (open || variant === "overlay") && value.trim().length >= 2 && sug.items.length > 0;
  const isBar = variant === "bar";
  const formClass = isBar ? "barsearch" : "search";

  return (
    <div className={isBar ? "barsearchwrap" : "searchwrap"} ref={box}>
      <form
        className={formClass}
        role="search"
        action="/search"
        onSubmit={(e) => {
          e.preventDefault();
          if (show && active >= 0) { pick(sug.items[active]); return; }
          clearTimeout(timer.current);
          const qTrim = value.trim();
          if (qTrim) navigate(`/search?q=${encodeURIComponent(qTrim)}`);
        }}
      >
        <label className="sr" htmlFor={qid}>{t.searchlabel}</label>
        <svg width={isBar ? 16 : 20} height={isBar ? 16 : 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
        </svg>
        <input
          ref={input} id={qid} name="q" type="search" autoComplete="off" enterKeyHint="search"
          autoFocus={autoFocus}
          placeholder={t.placeholder} value={value}
          role="combobox" aria-expanded={show} aria-controls={lid} aria-autocomplete="list"
          aria-activedescendant={show && active >= 0 ? `${lid}-${active}` : undefined}
          onFocus={() => { setOpen(true); if (sug.q !== value) fetchSug(value); }}
          onChange={(e) => { setValue(e.target.value); setOpen(true); go(e.target.value); }}
          onKeyDown={(e) => {
            // IME-safe Enter check per Modern Web Guidance
            if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) {
              e.preventDefault();
              return;
            }
            if (!show) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % sug.items.length); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a <= 0 ? sug.items.length - 1 : a - 1)); }
            else if (e.key === "Escape" && variant !== "overlay") { setOpen(false); }
          }}
        />
        {show && variant !== "overlay" && (
          <div className="suggest glass" id={lid} role="listbox" aria-label={t.suggest}>
            {sug.items.map((s, i) => (
              <a
                key={s.key} id={`${lid}-${i}`} role="option" aria-selected={i === active} href={s.href}
                className="sug" style={{ ["--i" as string]: i }}
                onPointerEnter={() => setActive(i)}
                onClick={(e) => { e.preventDefault(); pick(s); }}
              >
                <Pic p={{ key: s.key, brand: s.brand, name: cleanTitle(s.name), image: s.image }} />
                <span className="sname">{cleanTitle(s.name)}</span>
                <span className="sprice"><b>{tk(s.price, lang)}</b><small>{s.shops > 1 ? t.shopsN(digits(s.shops, lang)) : s.shop}</small></span>
              </a>
            ))}
            {sug.total > sug.items.length && (
              <a className="sugall" href={`/search?q=${encodeURIComponent(value.trim())}`}
                onClick={(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(value.trim())}`); }}>
                {t.seeAll(digits(sug.total.toLocaleString("en-IN"), lang))} →
              </a>
            )}
          </div>
        )}
      </form>

      {variant === "overlay" && show && (
        <div className="suggest-inline" id={lid} role="listbox" aria-label={t.suggest}>
          {sug.items.map((s, i) => (
            <a
              key={s.key} id={`${lid}-${i}`} role="option" aria-selected={i === active} href={s.href}
              className="sug" style={{ ["--i" as string]: i }}
              onClick={(e) => { e.preventDefault(); pick(s); }}
            >
              <Pic p={{ key: s.key, brand: s.brand, name: cleanTitle(s.name), image: s.image }} />
              <span className="sname">{cleanTitle(s.name)}</span>
              <span className="sprice"><b>{tk(s.price, lang)}</b><small>{s.shops > 1 ? t.shopsN(digits(s.shops, lang)) : s.shop}</small></span>
            </a>
          ))}
          {sug.total > sug.items.length && (
            <a className="sugall" href={`/search?q=${encodeURIComponent(value.trim())}`}
              onClick={(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(value.trim())}`); }}>
              {t.seeAll(digits(sug.total.toLocaleString("en-IN"), lang))} →
            </a>
          )}
        </div>
      )}

      {tries && variant !== "bar" && !(variant === "overlay" && show) && (
        <div className={`tries${triesGone && variant === "hero" ? " gone" : ""}`}>
          <span>{t.try}</span>
          {pickTries(seed).map((s) => (
            <button key={s} className="chip lift" type="button" onClick={() => demo(s)}>“{s}”</button>
          ))}
          {variant === "hero" && (
            <button className="triesx" type="button" aria-label={t.hideTip} onClick={hideTries}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
