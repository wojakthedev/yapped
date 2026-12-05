import "server-only";
import { cookies } from "next/headers";
import { config } from "./config";
import { seal, unseal } from "./crypto";

export interface ProfileLite {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string;
  created_at?: string;
  verified?: boolean;
  public_metrics?: { followers_count?: number; following_count?: number; tweet_count?: number; like_count?: number; listed_count?: number };
}

export type FollowState = "ok" | "honor" | "no";

export interface Session {
  v: 1;
  /** Authenticated X user id. The only id any data is ever fetched for. */
  uid: string;
  p: ProfileLite;
  /** Short-lived OAuth access token. Deleted as soon as the wrap is generated. */
  tok?: string;
  exp?: number;
  f: FollowState;
  fAt?: number;
  iat: number;
}

interface OAuthPending {
  s: string; // state
  v: string; // PKCE verifier
  t: number; // created at
}

const SESSION_TTL_S = 24 * 60 * 60;
const OAUTH_TTL_S = 10 * 60;

function names() {
  const cfg = config();
  const secure = cfg.siteUrlSet ? cfg.siteUrl.startsWith("https://") : cfg.isProd;
  return {
    secure,
    session: secure ? "__Host-yp_s" : "yp_s",
    oauth: secure ? "__Host-yp_o" : "yp_o",
  };
}

function secret(): string {
  const s = config().sessionSecret;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-insecure-session-secret-change-me-0000";
  throw new Error("SESSION_SECRET must be set (32+ characters)");
}

export function sessionSecret(): string {
  return secret();
}

/** True when sessions can be read and written (SESSION_SECRET set, or dev). */
export function sessionsEnabled(): boolean {
  try {
    secret();
    return true;
  } catch {
    return false;
  }
}

export async function readSession(): Promise<Session | null> {
  // Without a secret there can't be a valid session: report "signed out" instead of failing the page.
  if (!sessionsEnabled()) return null;
  const jar = await cookies();
  const s = await unseal<Session>(jar.get(names().session)?.value, secret());
  if (!s || s.v !== 1 || !s.uid) return null;
  if (Date.now() - s.iat > SESSION_TTL_S * 1000) return null;
  // Expired tokens are useless; drop them so we never try to use one.
  if (s.tok && s.exp && Date.now() > s.exp) {
    delete s.tok;
    delete s.exp;
  }
  return s;
}

export async function writeSession(s: Session): Promise<void> {
  const jar = await cookies();
  const n = names();
  jar.set(n.session, await seal(s, secret()), {
    httpOnly: true,
    secure: n.secure,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_S,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const n = names();
  jar.set(n.session, "", { httpOnly: true, secure: n.secure, sameSite: "lax", path: "/", maxAge: 0 });
  jar.set(n.oauth, "", { httpOnly: true, secure: n.secure, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function writeOAuthPending(p: Omit<OAuthPending, "t">): Promise<void> {
  const jar = await cookies();
  const n = names();
  jar.set(n.oauth, await seal({ ...p, t: Date.now() }, secret()), {
    httpOnly: true,
    secure: n.secure,
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_TTL_S,
  });
}

/** Reads and immediately deletes the pending OAuth state (single use). */
export async function takeOAuthPending(): Promise<OAuthPending | null> {
  const jar = await cookies();
  const n = names();
  const raw = jar.get(n.oauth)?.value;
  jar.set(n.oauth, "", { httpOnly: true, secure: n.secure, sameSite: "lax", path: "/", maxAge: 0 });
  const p = await unseal<OAuthPending>(raw, secret());
  if (!p || Date.now() - p.t > OAUTH_TTL_S * 1000) return null;
  return p;
}

export function followPassed(s: Session | null): boolean {
  return s?.f === "ok" || s?.f === "honor";
}
