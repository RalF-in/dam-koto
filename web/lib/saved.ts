/** Saved products live in this browser only (localStorage), so no account is needed. */
export type Saved = {
  key: string;
  name: string;
  brand: string | null;
  image: string | null;
  price: number;
  shop: string;
  href: string;
  at: number;
  target?: number | null;
};

const KEY = "dk-saved";
const EVT = "dk-saved";
const MAX = 40;

export function readSaved(): Saved[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}

function write(list: Saved[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch {}
  dispatchEvent(new Event(EVT));
}

export function toggleSaved(s: Omit<Saved, "at">): boolean {
  const list = readSaved();
  const has = list.some((x) => x.key === s.key);
  write(has ? list.filter((x) => x.key !== s.key) : [{ ...s, at: Date.now() }, ...list]);
  return !has;
}

/** Inserts or updates a saved product without toggling it off (used when setting a price alert). */
export function upsertSaved(s: Omit<Saved, "at">) {
  const list = readSaved();
  const idx = list.findIndex((x) => x.key === s.key);
  if (idx >= 0) {
    const prev = list[idx];
    const next = [...list];
    next[idx] = {
      ...prev,
      ...s,
      target: s.target !== undefined ? s.target : prev.target ?? null,
    };
    write(next);
    return;
  }
  write([{ ...s, at: Date.now() }, ...list]);
}

export function setSavedTarget(key: string, target: number | null) {
  const list = readSaved();
  const next = list.map((x) => (x.key === key ? { ...x, target } : x));
  write(next);
}

export function removeSaved(key: string) { write(readSaved().filter((x) => x.key !== key)); }

/** Subscribe for useSyncExternalStore; also follows other tabs. */
export function subscribeSaved(cb: () => void) {
  addEventListener(EVT, cb);
  const st = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  addEventListener("storage", st);
  return () => { removeEventListener(EVT, cb); removeEventListener("storage", st); };
}

let cache = { raw: "", list: [] as Saved[] };
export function savedSnapshot(): Saved[] {
  let raw = "";
  try { raw = localStorage.getItem(KEY) ?? "[]"; } catch {}
  if (raw !== cache.raw) cache = { raw, list: readSaved() };
  return cache.list;
}
const EMPTY: Saved[] = [];
export const savedServer = () => EMPTY;

export function buzz(ms = 10) { try { navigator.vibrate?.(ms); } catch {} }
