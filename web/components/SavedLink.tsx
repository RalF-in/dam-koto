"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { savedServer, savedSnapshot, subscribeSaved } from "@/lib/saved";
import { digits, type Lang } from "@/lib/i18n";

/** Top-bar bookmark with a count; hidden until something is saved. */
export default function SavedLink({ lang, label }: { lang: Lang; label: string }) {
  const n = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer).length;
  if (!n) return null;
  return (
    <Link className="icon lift savedlink" href="/saved" aria-label={`${label} (${n})`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
      <span className="count" aria-hidden="true">{digits(n, lang)}</span>
    </Link>
  );
}
