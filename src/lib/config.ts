import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";

export interface AppEnv {
  DB?: D1Database;
  [key: string]: unknown;
}

/** Cloudflare bindings when running on Workers (or `next dev` with the OpenNext dev proxy). */
export function cfEnv(): AppEnv {
  try {
    return getCloudflareContext().env as unknown as AppEnv;
  } catch {
    return {};
  }
}

function read(name: string): string | undefined {
  const fromCf = cfEnv()[name];
  if (typeof fromCf === "string" && fromCf !== "") return fromCf;
  const fromProcess = process.env[name];
  return fromProcess && fromProcess !== "" ? fromProcess : undefined;
}

function num(name: string, fallback: number, min: number, max: number): number {
  const raw = Number(read(name));
  if (!Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export const OWNER_FALLBACK = "WojakTheDev";

export function config() {
  const configuredSite = read("SITE_URL");
  const siteUrl = (configuredSite ?? "http://localhost:3000").replace(/\/+$/, "");
  return {
    siteUrl,
    /** False until SITE_URL is set; then the public URL is taken from the request (see publicSiteUrl). */
    siteUrlSet: Boolean(configuredSite),
    callbackUrl: read("X_CALLBACK_URL") ?? `${siteUrl}/api/auth/callback`,
    clientId: read("X_CLIENT_ID"),
    clientSecret: read("X_CLIENT_SECRET"),
    sessionSecret: read("SESSION_SECRET"),
    ownerUsername: (read("OWNER_X_USERNAME") ?? OWNER_FALLBACK).replace(/^@/, ""),
    year: num("WRAP_YEAR", new Date().getUTCFullYear(), 2006, 2100),
    /** Hard cap on posts fetched per wrap. Every post read is billed. */
    maxPosts: Math.round(num("MAX_POSTS_PER_USER", 500, 5, 3200)),
    dailyBudgetMicros: Math.round(num("DAILY_BUDGET_USD", 25, 0, 100_000) * 1_000_000),
    monthlyBudgetMicros: Math.round(num("MONTHLY_BUDGET_USD", 300, 0, 1_000_000) * 1_000_000),
    perUserDailyGenerations: Math.round(num("PER_USER_DAILY_GENERATIONS", 2, 1, 50)),
    /** What to do if X does not return `connection_status`: "block" (safe default) or "honor". */
    followFallback: read("FOLLOW_GATE_FALLBACK") === "honor" ? ("honor" as const) : ("block" as const),
    includeReposts: read("INCLUDE_REPOSTS") !== "false",
    /** "lite": wrap from the profile only (no paid post reads). "full": the 8-card post-based wrap. */
    wrapMode: read("WRAP_MODE") === "lite" ? ("lite" as const) : ("full" as const),
    /** Pay-per-use rates in micro-dollars. Check https://docs.x.com/x-api/getting-started/pricing */
    pricePostMicros: Math.round(num("X_PRICE_POST_READ_USD", 0.005, 0, 1) * 1_000_000),
    priceUserMicros: Math.round(num("X_PRICE_USER_READ_USD", 0.01, 0, 1) * 1_000_000),
    isProd: process.env.NODE_ENV === "production",
  };
}

export type AppConfig = ReturnType<typeof config>;

/**
 * The site's public origin. SITE_URL when set (recommended in production); otherwise derived from
 * the request's Host so a fresh workers.dev deploy works before SITE_URL is configured.
 */
export async function publicSiteUrl(): Promise<string> {
  const cfg = config();
  if (cfg.siteUrlSet) return cfg.siteUrl;
  const h = await headers();
  const host = h.get("host") ?? h.get("x-forwarded-host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return cfg.siteUrl;
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  const proto = h.get("x-forwarded-proto") === "http" || local ? "http" : "https";
  return `${proto}://${host}`;
}

/** OAuth redirect URI. Must be identical in the authorize request and the token exchange. */
export async function oauthCallbackUrl(): Promise<string> {
  return read("X_CALLBACK_URL") ?? `${await publicSiteUrl()}/api/auth/callback`;
}
