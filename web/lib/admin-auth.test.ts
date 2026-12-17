import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_TTL_SECONDS,
  createAdminToken,
  getAdminSecret,
  readCookie,
  verifyAdminPassword,
  verifyAdminToken,
} from "./admin-auth.ts";

const SECRET = "test-admin-secret-value-2026";

test("getAdminSecret fails closed when missing or short", () => {
  assert.equal(getAdminSecret({}), null);
  assert.equal(getAdminSecret({ ADMIN_SECRET: "short" }), null);
  assert.equal(getAdminSecret({ ADMIN_SECRET: `  ${SECRET}  ` }), SECRET);
});

test("verifyAdminPassword matches exact secret only", async () => {
  assert.equal(await verifyAdminPassword(SECRET, SECRET), true);
  assert.equal(await verifyAdminPassword(SECRET + "x", SECRET), false);
  assert.equal(await verifyAdminPassword("", SECRET), false);
  assert.equal(await verifyAdminPassword(SECRET, null), false);
});

test("signed token verifies before expiry and rejects tampering or expiry", async () => {
  const now = 1_800_000_000;
  const token = await createAdminToken(SECRET, now);
  assert.equal(await verifyAdminToken(token, SECRET, now + 10), true);
  assert.equal(await verifyAdminToken(token, "another-secret-value-2026", now + 10), false);
  assert.equal(await verifyAdminToken(token + "0", SECRET, now + 10), false);
  assert.equal(await verifyAdminToken(token, SECRET, now + ADMIN_TTL_SECONDS + 1), false);
  assert.equal(await verifyAdminToken(token, null, now + 10), false);
});

test("readCookie extracts cookie cleanly", () => {
  assert.equal(readCookie("foo=1; dk_admin=123.abc; bar=2", "dk_admin"), "123.abc");
  assert.equal(readCookie("foo=1; bar=2", "dk_admin"), null);
  assert.equal(readCookie(null, "dk_admin"), null);
});
