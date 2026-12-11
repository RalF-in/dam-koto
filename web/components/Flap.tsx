"use client";
import { useEffect, useRef, useState } from "react";
import { digits, tkRaw, tk, type Lang } from "@/lib/i18n";

/** Rolling receipt digits. Starts at zero and rolls up the first time it is seen (unless reduced motion). */
export default function Flap({ value, lang, className = "" }: { value: number; lang: Lang; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(true); return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const s = tkRaw(value);
  let j = 0;
  return (
    <span ref={ref} className={`flap ${className}`} role="img" aria-label={tk(value, lang)}>
      <span aria-hidden="true" style={{ display: "inline-flex" }}>
        {[...s].map((ch, i) =>
          /\d/.test(ch) ? (
            <span className="d" key={i}>
              <span className="r" style={{ ["--n" as string]: shown ? ch : 0, ["--j" as string]: j++ }}>
                {Array.from({ length: 10 }, (_, x) => <span key={x}>{digits(x, lang)}</span>)}
              </span>
            </span>
          ) : (
            <span className="c" key={i}>{ch}</span>
          ),
        )}
      </span>
    </span>
  );
}
