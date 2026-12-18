"use client";
import { useMemo, useState } from "react";

export type FacetItem = { value: string; label: string; count?: number; checked: boolean };

/**
 * Searchable + collapsible checklist or radio list for long Shop and Brand facets.
 * Keeps checked items visible and preserves all selected inputs in the DOM so GET forms submit cleanly.
 */
export default function FacetSearchList({
  name,
  type,
  items,
  anyLabel,
  placeholder,
  showAllLabel,
  showLessLabel,
  limit = 8,
}: {
  name: string;
  type: "checkbox" | "radio";
  items: FacetItem[];
  anyLabel?: string;
  placeholder: string;
  showAllLabel: string;
  showLessLabel: string;
  limit?: number;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => Number(b.checked) - Number(a.checked));
  }, [items]);

  const q = query.trim().toLowerCase();
  const hasMore = !q && sorted.length > limit;
  const anyChecked = type === "radio" && !sorted.some((x) => x.checked);

  return (
    <div style={{ display: "grid", gap: "var(--space-xs)" }}>
      {sorted.length > limit && (
        <input
          type="search"
          className="fsearch"
          data-nosubmit="1"
          placeholder={placeholder}
          aria-label={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      <div className="fchecks">
        {type === "radio" && anyLabel && (
          <label className="check" style={{ display: q && !anyLabel.toLowerCase().includes(q) ? "none" : undefined }}>
            <input type="radio" name={name} value="" defaultChecked={anyChecked} />
            <span>{anyLabel}</span>
          </label>
        )}
        {sorted.map((item, idx) => {
          const matches = !q || item.label.toLowerCase().includes(q);
          const visible = item.checked || (q ? matches : expanded || idx < limit);
          return (
            <label className="check" key={item.value} style={{ display: visible ? undefined : "none" }}>
              <input type={type} name={name} value={item.value} defaultChecked={item.checked} />
              <span>
                {item.label}
                {item.count != null && item.count > 0 && (
                  <span className="note"> {item.count.toLocaleString("en-IN")}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {hasMore && (
        <button type="button" className="fmore-btn" onClick={() => setExpanded((e) => !e)}>
          {expanded ? showLessLabel : showAllLabel}
        </button>
      )}
    </div>
  );
}
