/** Persisted delivery and payment preferences in localStorage so Compare and Product pages remember choices. */
export type DeliveryPref = { area: "shop" | "in" | "out"; pay: "cod" | "online" };

const KEY = "dk-delivery-pref";
const EVT = "dk-delivery-pref";
const DEFAULT: DeliveryPref = { area: "shop", pay: "cod" };

function parsePref(raw: string | null): DeliveryPref {
  if (!raw) return DEFAULT;
  try {
    const p = JSON.parse(raw) as Partial<DeliveryPref>;
    const area = p.area === "in" || p.area === "out" || p.area === "shop" ? p.area : "shop";
    const pay = p.pay === "online" || p.pay === "cod" ? p.pay : "cod";
    return { area, pay };
  } catch {
    return DEFAULT;
  }
}

export function readDeliveryPref(): DeliveryPref {
  try {
    return parsePref(localStorage.getItem(KEY));
  } catch {
    return DEFAULT;
  }
}

export function writeDeliveryPref(next: DeliveryPref) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  dispatchEvent(new Event(EVT));
}

export function subscribeDeliveryPref(cb: () => void) {
  addEventListener(EVT, cb);
  const st = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  addEventListener("storage", st);
  return () => {
    removeEventListener(EVT, cb);
    removeEventListener("storage", st);
  };
}

let cache: { raw: string; val: DeliveryPref } = { raw: "", val: DEFAULT };
export function deliveryPrefSnapshot(): DeliveryPref {
  let raw = "";
  try { raw = localStorage.getItem(KEY) ?? ""; } catch {}
  if (raw !== cache.raw) cache = { raw, val: parsePref(raw) };
  return cache.val;
}

export const deliveryPrefServer = () => DEFAULT;
