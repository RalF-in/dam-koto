"use client";
import Link from "next/link";
import { useState } from "react";

export type SubChip = { href: string; label: string; count?: number; active: boolean };

/** Horizontal subtype chips showing top N initially with an inline +N more expand toggle. */
export default function SubcatStrip({
  label,
  allHref,
  allLabel,
  allActive,
  chips,
  moreLabel,
  limit = 8,
}: {
  label: string;
  allHref: string;
  allLabel: string;
  allActive: boolean;
  chips: SubChip[];
  moreLabel: string;
  limit?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded || chips.length <= limit
    ? chips
    : chips.filter((c, i) => i < limit || c.active);
  const hiddenCount = chips.length - shown.length;

  return (
    <nav className="subcats" aria-label={label}>
      <Link className="chip small lift" href={allHref} aria-pressed={allActive}>{allLabel}</Link>
      {shown.map((c) => (
        <Link key={c.href} className="chip small lift" href={c.href} aria-pressed={c.active}>
          {c.label}
          {c.count != null && <span className="note" style={{ marginLeft: 4 }}>{c.count}</span>}
        </Link>
      ))}
      {hiddenCount > 0 && (
        <button type="button" className="chip small lift" onClick={() => setExpanded(true)}>
          {moreLabel}
        </button>
      )}
    </nav>
  );
}
