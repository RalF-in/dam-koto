"use client";
import { useEffect, useRef } from "react";

/** Submits the surrounding form as soon as one of its fields changes (used for the sort menu). */
export default function AutoSubmit() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const on = () => form.requestSubmit();
    form.addEventListener("change", on);
    return () => form.removeEventListener("change", on);
  }, []);
  return <span ref={ref} hidden />;
}
