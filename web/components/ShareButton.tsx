"use client";
import { dict, type Lang } from "@/lib/i18n";
import { buzz } from "@/lib/saved";
import { showToast } from "./Toast";

/** One-tap share button: uses native share sheet when available, otherwise copies the link with toast feedback. */
export default function ShareButton({ title, lang }: { title: string; lang: Lang }) {
  const t = dict(lang);

  const share = async () => {
    const url = window.location.href;
    buzz(8);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast({ message: t.linkCopied });
    } catch {
      showToast({ message: t.linkCopied });
    }
  };

  return (
    <button type="button" className="sharebtn lift" onClick={share}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
        <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
      </svg>
      <span>{t.share}</span>
    </button>
  );
}
