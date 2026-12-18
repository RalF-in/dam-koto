"use client";
import { useSyncExternalStore } from "react";
import { buzz, savedServer, savedSnapshot, subscribeSaved, toggleSaved, type Saved } from "@/lib/saved";
import { dict, type Lang } from "@/lib/i18n";
import { showToast } from "./Toast";

/** Compact bookmark toggle for listing rows; triggers toast confirmation on save/remove. */
export default function QuickSave({ item, lang }: { item: Omit<Saved, "at">; lang: Lang }) {
  const t = dict(lang);
  const list = useSyncExternalStore(subscribeSaved, savedSnapshot, savedServer);
  const on = list.some((x) => x.key === item.key);

  return (
    <button
      type="button"
      className={`qsave${on ? " on" : ""}`}
      aria-pressed={on}
      aria-label={`${on ? t.unsaveItem : t.saveItem}: ${item.name}`}
      title={on ? t.saved : t.save}
      onClick={() => {
        const nowOn = toggleSaved(item);
        buzz(nowOn ? 10 : 6);
        showToast({
          message: nowOn ? t.savedToast : t.removedToast,
          actionLabel: nowOn ? t.viewSaved : undefined,
          actionHref: nowOn ? "/saved" : undefined,
        });
      }}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3h12v18l-6-4.5L6 21z" />
      </svg>
    </button>
  );
}
