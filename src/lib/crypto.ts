// Web Crypto helpers that run the same on Cloudflare Workers, Node and the browser.

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomToken(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return b64url(arr);
}

export async function sha256(input: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(input)));
}

const keyCache = new Map<string, Promise<CryptoKey>>();

function aesKey(secret: string): Promise<CryptoKey> {
  const id = `aes:${secret}`;
  let k = keyCache.get(id);
  if (!k) {
    k = (async () => {
      const material = await crypto.subtle.importKey("raw", enc.encode(secret), "HKDF", false, ["deriveKey"]);
      return crypto.subtle.deriveKey(
        { name: "HKDF", hash: "SHA-256", salt: enc.encode("yapped-session-v1"), info: enc.encode("cookie-encryption") },
        material,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
      );
    })();
    keyCache.set(id, k);
  }
  return k;
}

function hmacKey(secret: string): Promise<CryptoKey> {
  const id = `hmac:${secret}`;
  let k = keyCache.get(id);
  if (!k) {
    k = crypto.subtle.importKey("raw", enc.encode(`yapped-user-key:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    keyCache.set(id, k);
  }
  return k;
}

/** AES-256-GCM encrypt a JSON value into a compact url-safe string. */
export async function seal(value: unknown, secret: string): Promise<string> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(JSON.stringify(value)));
  return `${b64url(iv)}.${b64url(ct)}`;
}

export async function unseal<T>(sealed: string | undefined, secret: string): Promise<T | null> {
  if (!sealed) return null;
  const [ivPart, ctPart] = sealed.split(".");
  if (!ivPart || !ctPart) return null;
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(ivPart) }, await aesKey(secret), fromB64url(ctPart));
    return JSON.parse(dec.decode(pt)) as T;
  } catch {
    return null;
  }
}

/** Stable, non-reversible key for a user id. Used for cache rows so raw X ids are never stored. */
export async function userKey(userId: string, secret: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(userId));
  return b64url(sig).slice(0, 43);
}

export async function pkceChallenge(verifier: string): Promise<string> {
  return b64url(await sha256(verifier));
}
