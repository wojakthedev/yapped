import "server-only";
import { NextResponse } from "next/server";
import { config, publicSiteUrl } from "./config";
import { userKey } from "./crypto";
import { sessionSecret } from "./session";
import { getStore } from "./store";

/** Bucket names include IPs and user ids, so only an HMAC of them is stored. */
const bucketKey = async (bucket: string) => `rl:${(await userKey(bucket, sessionSecret())).slice(0, 32)}`;

export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

/** CSRF defence for state-changing requests: the Origin must be our own site. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const site = new URL(config().siteUrl).origin;
  const self = new URL(req.url).origin;
  return origin === site || origin === self;
}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Fixed-window rate limit. Returns a 429 response when exceeded, otherwise null. */
export async function limit(bucket: string, max: number, windowSeconds: number): Promise<NextResponse | null> {
  const count = await getStore().hit(await bucketKey(bucket), windowSeconds);
  if (count > max) {
    return NextResponse.json(
      { error: "rate_limited", message: "Easy there, speedrunner. Try again in a bit." },
      { status: 429, headers: { "Retry-After": String(windowSeconds), "Cache-Control": "no-store" } },
    );
  }
  return null;
}

/** Same as `limit` but for GET redirects: returns true when over the limit. */
export async function overLimit(bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  return (await getStore().hit(await bucketKey(bucket), windowSeconds)) > max;
}

export async function redirectTo(path: string): Promise<NextResponse> {
  // Only ever redirect to fixed, same-site paths (no user-controlled targets).
  const safe = path.startsWith("/") && !path.startsWith("//") ? path : "/";
  return NextResponse.redirect(new URL(safe, await publicSiteUrl()), { status: 303, headers: { "Cache-Control": "no-store" } });
}
