import { digits, type Lang } from "./i18n.ts";

/** Strips trailing scraped date stamps like "2026-12-27" or "(2026-11-22)" and collapses whitespace. */
export function cleanTitle(name: string): string {
  return name
    .replace(/\s*(?:[([])?\b20\d{2}-\d{2}-\d{2}(?:[)\]])?\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);

export const itemHref = (it: { key: string; name: string }) => `/p/${it.key}-${slugify(it.name)}`;

/** "p123-cetaphil-gentle..." -> "p123" */
export const keyFromParam = (param: string) => /^([pl]\d+)/.exec(param)?.[1] ?? null;

export function sizeLabel(v: number | null, u: string | null, lang: Lang) {
  if (!v || !u) return null;
  const n = Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
  return `${digits(n, lang)}\u00a0${u}`;
}
