export const ALERT_COOKIE = "dk-alert-v1";
export const MAX_TOTAL_ALERTS = 10_000;
export const MAX_ALERTS_PER_EMAIL = 25;
export const VERIFY_COOLDOWN_SEC = 120;
export const MAX_VERIFY_ATTEMPTS = 5;
export const MIN_DROP_TAKA = 10;
export const MIN_DROP_RATIO = 0.01;
export const COOKIE_MAX_AGE_SEC = 180 * 24 * 60 * 60;

const EMAIL_RE =
  /^[^\s@<>()[\],;:\\"]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) return null;
  return email;
}

/** Parses optional user target price in BDT (accepts Bangla digits, commas, and ৳). */
export function parseTargetPrice(raw: unknown): number | null | "invalid" {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw)
    .replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)))
    .replace(/[৳,\s]/g, "");
  if (!cleaned) return null;
  if (!/^\d+$/.test(cleaned)) return "invalid";
  const n = Number(cleaned);
  if (!Number.isSafeInteger(n) || n <= 0 || n > 100_000_000) return "invalid";
  return n;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  if (!str || !/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  try {
    const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export function randomToken(bytes = 24): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return toBase64Url(buf);
}

function resolveSecret(secret?: string): string {
  return secret || process.env.ALERT_SECRET || `dk-alert-v1:${process.env.DATABASE_URL ?? "dev-only"}`;
}

export async function hmacKey(secret?: string): Promise<CryptoKey> {
  const raw = new TextEncoder().encode(resolveSecret(secret));
  return globalThis.crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signVerifiedEmail(email: string, secret?: string, nowMs = Date.now()): Promise<string> {
  const norm = normalizeEmail(email);
  if (!norm) throw new Error("Invalid email for cookie signature");
  const payload = `${norm}|${nowMs}`;
  const payloadBytes = new TextEncoder().encode(payload);
  const key = await hmacKey(secret);
  const sig = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, payloadBytes));
  return `${toBase64Url(payloadBytes)}.${toBase64Url(sig)}`;
}

export async function verifyEmailCookie(
  cookie: string | undefined | null,
  secret?: string,
  nowMs = Date.now(),
): Promise<string | null> {
  if (!cookie || typeof cookie !== "string") return null;
  const dot = cookie.indexOf(".");
  if (dot <= 0 || dot !== cookie.lastIndexOf(".")) return null;
  const payloadBytes = fromBase64Url(cookie.slice(0, dot));
  const sigBytes = fromBase64Url(cookie.slice(dot + 1));
  if (!payloadBytes || !sigBytes) return null;

  const key = await hmacKey(secret);
  const expectedSig = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, payloadBytes as BufferSource));
  if (expectedSig.length !== sigBytes.length) return null;
  let diff = 0;
  for (let i = 0; i < expectedSig.length; i++) diff |= expectedSig[i] ^ sigBytes[i];
  if (diff !== 0) return null;

  const decoded = new TextDecoder().decode(payloadBytes);
  const bar = decoded.lastIndexOf("|");
  if (bar <= 0) return null;
  const email = normalizeEmail(decoded.slice(0, bar));
  const iat = Number(decoded.slice(bar + 1));
  if (!email || !Number.isFinite(iat)) return null;
  if (nowMs - iat > COOKIE_MAX_AGE_SEC * 1000 || iat - nowMs > 60_000) return null;
  return email;
}

export type TriggerInput = {
  bestPrice: number;
  anyStock: boolean;
  targetPrice: number | null;
  baselinePrice: number;
  wasInStock: boolean;
  lastNotifiedPrice: number | null;
};

export type TriggerResult = {
  trigger: boolean;
  reason: "target" | "drop" | "back_in_stock" | null;
};

/** Decides whether an active price alert should fire and for what reason. Mirrors scrapers/notify.py. */
export function shouldTriggerAlert(input: TriggerInput): TriggerResult {
  const { bestPrice, anyStock, targetPrice, baselinePrice, wasInStock, lastNotifiedPrice } = input;
  if (!anyStock || bestPrice <= 0) return { trigger: false, reason: null };

  // Back in stock after being tracked while sold out
  if (!wasInStock) {
    if (targetPrice != null && bestPrice > targetPrice) return { trigger: false, reason: null };
    if (lastNotifiedPrice != null && bestPrice >= lastNotifiedPrice) return { trigger: false, reason: null };
    return { trigger: true, reason: "back_in_stock" };
  }

  const ref = lastNotifiedPrice ?? baselinePrice;
  const minDrop = Math.max(MIN_DROP_TAKA, Math.round(ref * MIN_DROP_RATIO));

  if (targetPrice != null) {
    if (bestPrice > targetPrice) return { trigger: false, reason: null };
    if (lastNotifiedPrice == null) return { trigger: true, reason: "target" };
    return bestPrice <= lastNotifiedPrice - minDrop
      ? { trigger: true, reason: "drop" }
      : { trigger: false, reason: null };
  }

  return bestPrice <= ref - minDrop ? { trigger: true, reason: "drop" } : { trigger: false, reason: null };
}

export function siteUrl(req?: Request): string {
  const envUrl = process.env.SITE_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl.replace(/\/+$/, "");
  if (req) {
    try {
      const origin = new URL(req.url).origin;
      if (/^https?:\/\//i.test(origin)) return origin.replace(/\/+$/, "");
    } catch {}
  }
  return "https://dam-koto.dam-koto-bd.workers.dev";
}
