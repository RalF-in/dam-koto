"use client";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import SearchBox from "./SearchBox";
import { dict, type Lang } from "@/lib/i18n";

/**
 * Mobile search trigger + native modal <dialog> overlay (with Safari outside-click fallback).
 * Follows Modern Web Guidance for accessible modal dialogs.
 */
export default function SearchOverlay({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const dlgRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [openKey, setOpenKey] = useState(0);

  const open = () => {
    setOpenKey((k) => k + 1);
    dlgRef.current?.showModal();
  };
  const close = () => dlgRef.current?.close();

  // Safari fallback for closedby="any" (requires pointerdown + pointerup outside dialog box)
  useEffect(() => {
    const dlg = dlgRef.current;
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e: PointerEvent) => { pressedOutside = outside(e); };
    const up = (e: PointerEvent) => { if (pressedOutside && outside(e)) dlg.close(); };
    dlg.addEventListener("pointerdown", down);
    dlg.addEventListener("pointerup", up);
    return () => {
      dlg.removeEventListener("pointerdown", down);
      dlg.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className="icon searchbtn lift"
        aria-label={t.searchOpen}
        aria-haspopup="dialog"
        onClick={open}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" />
        </svg>
      </button>
      <dialog
        ref={dlgRef}
        className="search-dialog glass"
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="sd-head">
          <h1 id={titleId} className="sd-title">{t.searchOpen}</h1>
          <button type="button" className="icon lift" aria-label={t.close} onClick={close}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="sd-body">
          <Suspense>
            <SearchBox key={openKey} lang={lang} variant="overlay" autoFocus tries seed={0.42} onNavigate={close} />
          </Suspense>
        </div>
      </dialog>
    </>
  );
}
