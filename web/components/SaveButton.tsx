"use client";
import { useSyncExternalStore } from "react";
import { savedServer, savedSnapshot, subscribeSaved, toggleSaved, buzz, type Saved } from "@/lib/saved";
import { dict, type Lang } from "@/lib/i18n";

/** Bookmark toggle with a small haptic tick. */
export default function SaveButton({ item, lang }: { item: Omit<Saved, "at">; lang: Lang }) {
  const t = dict(lang);
  const list = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer);
  const on = list.some((x) => x.key === item.key);
  return (
    <button
      type="button" className={`savebtn lift${on ? " on" : ""}`} aria-pressed={on}
      onClick={() => { toggleSaved(item); buzz(on ? 6 : 12); }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
      <span>{on ? t.saved : t.save}</span>
    </button>
  );
}
