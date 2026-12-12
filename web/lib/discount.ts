/**
 * Fake-discount check. We only state facts from our own price history and stay
 * neutral: no verdict until we have watched a price for at least MIN_DAYS days.
 * The deals feed uses the same "raised" rule in SQL (lib/data.ts, getDeals).
 */
export type Day = { d: string; price: number; regular: number | null };

export type DiscountNote =
  | { kind: "raised"; from: number; to: number; on: string }
  | { kind: "rare"; days: number }
  | null;

export const MIN_DAYS = 14;

export function checkDiscount(history: Day[], price: number, was: number | null, today = new Date()): DiscountNote {
  if (!was || was <= price) return null;
  const cutoff = new Date(today);
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  const last30 = history.filter((h) => new Date(h.d) > cutoff).sort((a, b) => a.d.localeCompare(b.d));
  if (last30.length < MIN_DAYS) return null;

  // 1. The regular price was pushed up by 10% or more shortly before the sale,
  //    and today's "sale" price is not really below the old regular price.
  for (let i = 1; i < last30.length; i++) {
    const a = last30[i - 1].regular, b = last30[i].regular;
    if (a && b && b >= a * 1.1 && b === was && price >= a * 0.97) {
      return { kind: "raised", from: a, to: b, on: last30[i].d };
    }
  }

  // 2. The crossed-out price was almost never the price anyone paid.
  if (was >= price * 1.1) {
    const days = last30.filter((h) => h.price >= was * 0.98).length;
    if (days <= 3) return { kind: "rare", days };
  }
  return null;
}
