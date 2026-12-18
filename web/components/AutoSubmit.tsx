"use client";
import { useEffect, useRef } from "react";

/** Submits the surrounding form when one of its filter/sort fields changes (skips local facet filter inputs). */
export default function AutoSubmit() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const on = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.dataset.nosubmit) return;
      form.requestSubmit();
    };
    form.addEventListener("change", on);
    return () => form.removeEventListener("change", on);
  }, []);
  return <span ref={ref} hidden />;
}
