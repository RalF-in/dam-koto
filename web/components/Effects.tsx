"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Page-wide behaviour: the mobile top bar hides on scroll down and returns on scroll up
 *  (desktop stays pinned so nav, search, and sticky sidebar stay anchored), sections rise in on scroll,
 *  and the product picture eases back subtly. */
export default function Effects() {
  const path = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    let lastY = scrollY, ticking = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desk = matchMedia("(min-width: 1024px)");
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY, bar = document.getElementById("bar");
        const menuOpen = document.getElementById("menu")?.classList.contains("open");
        if (bar) {
          if (desk.matches) bar.classList.remove("hide");
          else if (y > lastY + 6 && y > 70 && !menuOpen) bar.classList.add("hide");
          else if (y < lastY - 6 || y < 70) bar.classList.remove("hide");
        }
        lastY = y;
        const big = document.querySelector<HTMLElement>(".p-head .pic");
        if (big && !reduce) big.style.setProperty("--ps", (1 - Math.min(y, 360) * 0.00012).toFixed(4));
        ticking = false;
      });
    };
    const onDeskChange = () => {
      if (desk.matches) document.getElementById("bar")?.classList.remove("hide");
    };
    addEventListener("scroll", onScroll, { passive: true });
    desk.addEventListener("change", onDeskChange);
    const vis = () => document.querySelectorAll<HTMLElement>(".wash i").forEach((i) => (i.style.animationPlayState = document.hidden ? "paused" : ""));
    document.addEventListener("visibilitychange", vis);
    return () => {
      removeEventListener("scroll", onScroll);
      desk.removeEventListener("change", onDeskChange);
      document.removeEventListener("visibilitychange", vis);
    };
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
