"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { dict, type Lang } from "@/lib/i18n";

const TRIES = ["sunscrin", "ফেসওয়াশ", "lipstik"];

/** Search as you type. Results are rendered on the server; this only keeps ?q= in the URL in step with the box. */
export default function SearchBox({ lang, tries = true }: { lang: Lang; tries?: boolean }) {
  const t = dict(lang);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.getElementById("list")?.classList.toggle("pending", pending);
  }, [pending]);

  const go = (q: string, delay = 320) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const target = path === "/" || path === "/search" ? path : "/search";
      const u = new URLSearchParams();
      if (q.trim()) u.set("q", q.trim());
      start(() => router.replace(`${target}${u.size ? "?" + u : ""}`, { scroll: false }));
    }, delay);
  };

  const demo = (s: string) => {
    input.current?.focus();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(s); go(s, 0); return; }
    let i = 0;
    const typ = () => {
      i++;
      setValue(s.slice(0, i));
      if (i < [...s].length) setTimeout(typ, 60);
      else go(s, 0);
    };
    setValue("");
    typ();
  };

  return (
    <>
      <form
        className="search"
        role="search"
        action="/search"
        onSubmit={(e) => {
          e.preventDefault();
          input.current?.blur();
          clearTimeout(timer.current);
          if (value.trim()) start(() => router.push(`/search?q=${encodeURIComponent(value.trim())}`));
        }}
      >
        <label className="sr" htmlFor="q">{t.searchlabel}</label>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input
          ref={input} id="q" name="q" type="search" autoComplete="off" enterKeyHint="search"
          placeholder={t.placeholder} value={value}
          onChange={(e) => { setValue(e.target.value); go(e.target.value); }}
        />
      </form>
      {tries && (
        <div className="tries">
          <span>{t.try}</span>
          {TRIES.map((s) => (
            <button key={s} className="chip lift" type="button" onClick={() => demo(s)}>“{s}”</button>
          ))}
        </div>
      )}
    </>
  );
}
