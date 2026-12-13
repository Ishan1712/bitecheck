/* One passcode, one person. On Vercel the app is on the public internet, so
 * every page and API route sits behind it (see src/middleware.ts).
 *
 * The cookie holds an HMAC of a fixed message keyed by the passcode — never
 * the passcode itself. Changing BITECHECK_PASSCODE in Vercel signs every device
 * out at once. Web Crypto only, so this runs in the Edge middleware too. */

export const COOKIE = "bitecheck_session";
export const MAX_AGE = 60 * 60 * 24 * 365;          // a year — it's your phone

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

export async function sessionToken(passcode: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(passcode), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode("bitecheck-session-v1")));
}

/** Length-independent comparison, so timing doesn't leak how much matched. */
export function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/** Auth is on when a passcode is configured. In production it is required:
 *  a deployment without one refuses to serve rather than serving openly. */
export const passcode = () => process.env.BITECHECK_PASSCODE ?? "";
export const authRequired = () => passcode() !== "" || process.env.NODE_ENV === "production";
