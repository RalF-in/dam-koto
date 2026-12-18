"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { savedServer, savedSnapshot, subscribeSaved } from "@/lib/saved";
import { digits, type Lang } from "@/lib/i18n";

/** Top-bar bookmark link; always visible for quick access, with a count badge once items are saved. */
export default function SavedLink({ lang, label }: { lang: Lang; label: string }) {
  const n = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer).length;
  return (
    <Link className="icon lift savedlink" href="/saved" aria-label={n ? `${label} (${n})` : label}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill={n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3h12v18l-6-4.5L6 21z" />
      </svg>
      {n > 0 && <span className="count" aria-hidden="true">{digits(n, lang)}</span>}
    </Link>
  );
}
