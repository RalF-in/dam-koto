"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Page-wide behaviour: the top header bar hides cleanly on scroll down and returns on scroll up
 *  across both desktop and mobile (staying visible while focused, with menus/dialogs open, or near
 *  the top), sections rise in on scroll, and the product picture eases back subtly. */
export default function Effects() {
  const path = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    const clampY = () => {
      const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      return Math.max(0, Math.min(scrollY, max));
    };
    let lastY = clampY(), acc = 0, ticking = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const setHidden = (next: boolean) => {
      const bar = document.getElementById("bar");
      bar?.classList.toggle("hide", next);
      document.documentElement.classList.toggle("bar-hidden", next);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = clampY();
        const bar = document.getElementById("bar");
        const menuOpen = Boolean(document.getElementById("menu")?.classList.contains("open"));
        const modalOpen = Boolean(document.querySelector("dialog[open]"));
        const focusedInBar = Boolean(bar?.matches(":focus-within"));
        if (bar) {
          const isHidden = bar.classList.contains("hide");
          const threshold = Math.max(bar.offsetHeight + 16, 70);
          const dy = y - lastY;
          if (y <= threshold || menuOpen || modalOpen || focusedInBar) {
            acc = 0;
            if (isHidden) setHidden(false);
          } else if (dy !== 0) {
            // Reset accumulator on direction reversal so small jitter never triggers a toggle,
            // while gentle trackpad scrolls still accumulate cleanly.
            acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
            if (acc >= 12 && !isHidden) {
              setHidden(true);
              acc = 0;
            } else if (acc <= -10 && isHidden) {
              setHidden(false);
              acc = 0;
            }
          }
        }
        lastY = y;
        const big = document.querySelector<HTMLElement>(".p-head .pic");
        if (big && !reduce) big.style.setProperty("--ps", (1 - Math.min(y, 360) * 0.00012).toFixed(4));
        ticking = false;
      });
    };

    const onFocusIn = (e: FocusEvent) => {
      const bar = document.getElementById("bar");
      if (bar && e.target instanceof Node && bar.contains(e.target)) {
        acc = 0;
        if (bar.classList.contains("hide")) setHidden(false);
      }
    };

    const vis = () => document.querySelectorAll<HTMLElement>(".wash i").forEach((i) => (i.style.animationPlayState = document.hidden ? "paused" : ""));
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("visibilitychange", vis);
    return () => {
      removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  useEffect(() => {
    document.getElementById("bar")?.classList.remove("hide");
    document.documentElement.classList.remove("bar-hidden");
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
