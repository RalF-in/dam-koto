import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEmail,
  parseTargetPrice,
  shouldTriggerAlert,
  signVerifiedEmail,
  verifyEmailCookie,
} from "./alerts.ts";

test("normalizeEmail trims, lowercases, and rejects malformed addresses", () => {
  assert.equal(normalizeEmail("  User@Example.COM "), "user@example.com");
  assert.equal(normalizeEmail("bad@localhost"), null);
  assert.equal(normalizeEmail("bad email@example.com"), null);
  assert.equal(normalizeEmail("a\nb@example.com"), null);
  assert.equal(normalizeEmail(null), null);
});

test("parseTargetPrice accepts integers, Bangla digits, and blanks", () => {
  assert.equal(parseTargetPrice(""), null);
  assert.equal(parseTargetPrice("   "), null);
  assert.equal(parseTargetPrice(null), null);
  assert.equal(parseTargetPrice("৳1,250"), 1250);
  assert.equal(parseTargetPrice("১২৫০"), 1250);
  assert.equal(parseTargetPrice("0"), "invalid");
  assert.equal(parseTargetPrice("-50"), "invalid");
  assert.equal(parseTargetPrice("12.5"), "invalid");
  assert.equal(parseTargetPrice("abc"), "invalid");
});

test("HMAC cookie signs, verifies, and rejects tampering or expiry", async () => {
  const secret = "test-secret-key";
  const now = 1_700_000_000_000;
  const tok = await signVerifiedEmail("Shopper@Example.com", secret, now);
  assert.equal(await verifyEmailCookie(tok, secret, now + 1000), "shopper@example.com");
  assert.equal(await verifyEmailCookie(tok, "wrong-secret", now + 1000), null);
  const tampered = tok.slice(0, -1) + (tok.endsWith("A") ? "B" : "A");
  assert.equal(await verifyEmailCookie(tampered, secret, now + 1000), null);
  // Expired (> 180 days)
  assert.equal(await verifyEmailCookie(tok, secret, now + 181 * 86_400_000), null);
});

test("shouldTriggerAlert handles target hits, ratcheting, noise filtering, and OOS", () => {
  // Suppress while out of stock
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 800,
      anyStock: false,
      targetPrice: 900,
      baselinePrice: 1200,
      wasInStock: true,
      lastNotifiedPrice: null,
    }),
    { trigger: false, reason: null },
  );

  // Target price first hit (even exact match or small drop to reach target)
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 1000,
      anyStock: true,
      targetPrice: 1000,
      baselinePrice: 1005,
      wasInStock: true,
      lastNotifiedPrice: null,
    }),
    { trigger: true, reason: "target" },
  );

  // Bouncing or tiny noise after notification does not spam
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 995,
      anyStock: true,
      targetPrice: 1000,
      baselinePrice: 1200,
      wasInStock: true,
      lastNotifiedPrice: 1000,
    }),
    { trigger: false, reason: null },
  );

  // Meaningful further drop below lastNotifiedPrice re-alerts
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 950,
      anyStock: true,
      targetPrice: 1000,
      baselinePrice: 1200,
      wasInStock: true,
      lastNotifiedPrice: 1000,
    }),
    { trigger: true, reason: "drop" },
  );

  // Any-drop mode ignores < max(10, 1%) noise
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 4985,
      anyStock: true,
      targetPrice: null,
      baselinePrice: 5000,
      wasInStock: true,
      lastNotifiedPrice: null,
    }),
    { trigger: false, reason: null },
  );
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 4940,
      anyStock: true,
      targetPrice: null,
      baselinePrice: 5000,
      wasInStock: true,
      lastNotifiedPrice: null,
    }),
    { trigger: true, reason: "drop" },
  );

  // Back in stock triggers when in stock again and target (if any) is met
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 1100,
      anyStock: true,
      targetPrice: 1000,
      baselinePrice: 1100,
      wasInStock: false,
      lastNotifiedPrice: null,
    }),
    { trigger: false, reason: null },
  );
  assert.deepEqual(
    shouldTriggerAlert({
      bestPrice: 980,
      anyStock: true,
      targetPrice: 1000,
      baselinePrice: 1100,
      wasInStock: false,
      lastNotifiedPrice: null,
    }),
    { trigger: true, reason: "back_in_stock" },
  );
});
