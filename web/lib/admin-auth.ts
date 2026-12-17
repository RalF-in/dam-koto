/**
 * Stateless signed-cookie authentication for /admin using Web Crypto (HMAC-SHA256).
 * Works identically in Cloudflare Workers and Node 22. Fail-closed if ADMIN_SECRET is unset or too short.
 */
export const ADMIN_COOKIE = "dk_admin";
export const ADMIN_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const MIN_SECRET_LEN = 12;

const enc = new TextEncoder();

export function getAdminSecret(env: Record<string, string | undefined> = process.env): string | null {
  const s = env.ADMIN_SECRET?.trim() ?? "";
  return s.length >= MIN_SECRET_LEN ? s : null;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

async function hmacHex(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time password verification against ADMIN_SECRET (compares SHA-256 digests so length never leaks). */
export async function verifyAdminPassword(candidate: string, secret: string | null = getAdminSecret()): Promise<boolean> {
  if (!secret || !candidate) return false;
  const [a, b] = await Promise.all([sha256(candidate), sha256(secret)]);
  return timingSafeEqual(a, b);
}

/** Create a signed session token: "<exp_unix>.<hmac_hex>". */
export async function createAdminToken(
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  const exp = String(nowSec + ADMIN_TTL_SECONDS);
  const sig = await hmacHex(`dk-admin:${exp}`, secret);
  return `${exp}.${sig}`;
}

/** Verify a signed session token against ADMIN_SECRET and expiration time. */
export async function verifyAdminToken(
  token: string | undefined | null,
  secret: string | null = getAdminSecret(),
  nowSec: number = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!secret || !token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return false;
  const expStr = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d{9,12}$/.test(expStr) || !/^[0-9a-f]{64}$/.test(sig)) return false;
  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp) || exp <= nowSec || exp > nowSec + ADMIN_TTL_SECONDS + 300) return false;
  const expected = await hmacHex(`dk-admin:${expStr}`, secret);
  return timingSafeEqual(enc.encode(sig), enc.encode(expected));
}

export function adminCookieHeader(token: string, secure: boolean): string {
  const parts = [
    `${ADMIN_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${ADMIN_TTL_SECONDS}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearAdminCookieHeader(secure: boolean): string {
  const parts = [`${ADMIN_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

/** Read a named cookie value from a raw Cookie header. */
export function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return null;
}

/** Defense-in-depth same-origin check for mutating admin requests. */
export function isSameOriginRequest(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}
