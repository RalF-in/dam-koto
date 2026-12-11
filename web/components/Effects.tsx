"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Page-wide behaviour from the prototype: the top bar hides on the way down,
 *  sections rise in as they scroll into view, and the product picture eases back. */
export default function Effects() {
  const path = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    let lastY = scrollY, ticking = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY, bar = document.getElementById("bar");
        const menuOpen = document.getElementById("menu")?.classList.contains("open");
        if (bar) {
          if (y > lastY + 6 && y > 70 && !menuOpen) bar.classList.add("hide");
          else if (y < lastY - 6 || y < 70) bar.classList.remove("hide");
        }
        lastY = y;
        const big = document.querySelector<HTMLElement>(".p-head .pic");
        if (big && !reduce) big.style.setProperty("--ps", (1 - Math.min(y, 360) * 0.00012).toFixed(4));
        ticking = false;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    const vis = () => document.querySelectorAll<HTMLElement>(".wash i").forEach((i) => (i.style.animationPlayState = document.hidden ? "paused" : ""));
    document.addEventListener("visibilitychange", vis);
    return () => { removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", vis); };
  }, []);

  useEffect(() => {
    document.getElementById("bar")?.classList.remove("hide");
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    const watch = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path, params]);

  return null;
}
