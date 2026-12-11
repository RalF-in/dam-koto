import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDiscount, type Day } from "./discount.ts";

const today = new Date("2026-12-11T12:00:00Z");
const days = (n: number, f: (i: number) => Omit<Day, "d">): Day[] =>
  Array.from({ length: n }, (_, i) => {
    const x = new Date(today); x.setUTCDate(x.getUTCDate() - (n - 1 - i));
    return { d: x.toISOString().slice(0, 10), ...f(i) };
  });

test("no verdict without enough history", () => {
  assert.equal(checkDiscount(days(5, () => ({ price: 900, regular: 1200 })), 900, 1200, today), null);
});
test("regular price pushed up before a sale", () => {
  const h = days(28, (i) => (i < 20 ? { price: 1000, regular: 1000 } : { price: 1000, regular: 1400 }));
  const n = checkDiscount(h, 1000, 1400, today);
  assert.equal(n?.kind, "raised");
  assert.deepEqual(n && n.kind === "raised" ? [n.from, n.to] : null, [1000, 1400]);
});
test("crossed-out price that nobody paid", () => {
  const h = days(30, () => ({ price: 1099, regular: 1650 }));
  assert.deepEqual(checkDiscount(h, 1099, 1650, today), { kind: "rare", days: 0 });
});
test("a real sale after weeks at full price is not flagged", () => {
  const h = days(30, (i) => (i < 25 ? { price: 1650, regular: 1650 } : { price: 1300, regular: 1650 }));
  assert.equal(checkDiscount(h, 1300, 1650, today), null);
});
