/**
 * HMAC-SHA-256 signing for cookie values. Uses Web Crypto so it runs both in
 * middleware (edge runtime) and in Node.
 */

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function sign(secret: string, value: string): Promise<string> {
  return `${value}.${await hmac(secret, value)}`;
}

/** Returns the original value if the signature is valid, otherwise null. */
export async function unsign(secret: string, signed: string | undefined): Promise<string | null> {
  if (!signed) return null;
  const separator = signed.lastIndexOf(".");
  if (separator <= 0) return null;
  const value = signed.slice(0, separator);
  const signature = signed.slice(separator + 1);
  return timingSafeEqual(signature, await hmac(secret, value)) ? value : null;
}

/** Compares two secrets without leaking their contents through timing. */
export async function secretsMatch(secret: string, a: string, b: string): Promise<boolean> {
  return timingSafeEqual(await hmac(secret, a), await hmac(secret, b));
}
