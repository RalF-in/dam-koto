"use client";
import { useEffect, useId, useRef } from "react";

/**
 * Mobile filter bottom-sheet drawer built on native modal <dialog> with Safari closedby fallback.
 */
export default function FilterDrawer({
  triggerLabel,
  title,
  closeLabel,
  children,
}: {
  triggerLabel: string;
  title: string;
  closeLabel: string;
  children: React.ReactNode;
}) {
  const dlgRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const open = () => dlgRef.current?.showModal();
  const close = () => dlgRef.current?.close();

  // Safari fallback for closedby="any"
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
      <button type="button" className="chip lift drawer-trigger" aria-haspopup="dialog" onClick={open}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        {triggerLabel}
      </button>
      <dialog
        ref={dlgRef}
        className="fdrawer"
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="fd-head">
          <h1 id={titleId}>{title}</h1>
          <button type="button" className="icon lift" aria-label={closeLabel} onClick={close}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="fd-body" onSubmit={() => close()}>
          {children}
        </div>
      </dialog>
    </>
  );
}
