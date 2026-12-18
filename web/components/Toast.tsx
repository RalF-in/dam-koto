"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

export type ToastPayload = {
  message: string;
  actionLabel?: string;
  actionHref?: string;
};

type ToastItem = ToastPayload & { id: number };

/** Dispatch a non-intrusive toast notification anywhere on the client. */
export function showToast(payload: ToastPayload) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastPayload>("dk-toast", { detail: payload }));
}

/**
 * Accessible toast region following Modern Web Guidance (persistent-toast-notifications):
 * - Non-blocking manual popover when supported (so clicks elsewhere work normally and focus isn't stolen)
 * - Polite live-region fallback + optional ariaNotify
 * - Explicit Close button, pauses timer on focus/hover, respects reduced motion
 */
export default function Toast({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const [item, setItem] = useState<ToastItem | null>(null);
  const [announced, setAnnounced] = useState("");
  const popRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const paused = useRef(false);
  const seq = useRef(0);
  const priorFocus = useRef<HTMLElement | null>(null);

  const hide = useCallback((returnFocus = false) => {
    clearTimeout(timer.current);
    const el = popRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    try {
      if (el && el.matches(":popover-open")) el.hidePopover?.();
    } catch {}
    setItem(null);
    if (returnFocus && priorFocus.current && document.contains(priorFocus.current)) {
      priorFocus.current.focus();
    }
    priorFocus.current = null;
  }, []);

  const scheduleHide = useCallback(() => {
    clearTimeout(timer.current);
    if (paused.current) return;
    timer.current = setTimeout(() => hide(false), 4200);
  }, [hide]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastPayload>).detail;
      if (!detail?.message) return;
      // Suppress background toasts if a modal dialog is open
      if (document.querySelector("dialog[open]")) return;
      const id = ++seq.current;
      priorFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setItem({ ...detail, id });
      const announcement = detail.actionLabel
        ? `${detail.message}. ${detail.actionLabel}`
        : detail.message;
      const doc = document as Document & { ariaNotify?: (msg: string) => void };
      if (typeof doc.ariaNotify === "function") {
        try { doc.ariaNotify(announcement); } catch {}
      } else {
        setAnnounced("");
        requestAnimationFrame(() => setAnnounced(announcement));
      }
      scheduleHide();
    };
    window.addEventListener("dk-toast", onToast);
    return () => {
      window.removeEventListener("dk-toast", onToast);
      clearTimeout(timer.current);
    };
  }, [scheduleHide]);

  useEffect(() => {
    const el = popRef.current as (HTMLDivElement & { showPopover?: () => void }) | null;
    if (!el || !item) return;
    if ("popover" in HTMLElement.prototype && typeof el.showPopover === "function") {
      try {
        if (!el.matches(":popover-open")) el.showPopover();
      } catch {}
    }
  }, [item]);

  return (
    <>
      <div className="sr" aria-live="polite" aria-atomic="true">{announced}</div>
      <div className="toast-region" role="region" aria-label={t.notifications}>
        {item && (
          <div
            ref={popRef}
            key={item.id}
            className="toast"
            {...({ popover: "manual" } as Record<string, string>)}
            onMouseEnter={() => { paused.current = true; clearTimeout(timer.current); }}
            onMouseLeave={() => { paused.current = false; scheduleHide(); }}
            onFocusCapture={() => { paused.current = true; clearTimeout(timer.current); }}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                paused.current = false;
                scheduleHide();
              }
            }}
          >
            <span className="toast-msg">{item.message}</span>
            {item.actionHref && item.actionLabel && (
              <Link className="chip small lift toast-act" href={item.actionHref} onClick={() => hide(false)}>
                {item.actionLabel}
              </Link>
            )}
            <button
              type="button"
              className="toast-x"
              aria-label={t.dismiss}
              onClick={() => hide(true)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
