import "server-only";
import type { AppConfig } from "./config";
import type { ProfileLite } from "./session";
import type { RawPost } from "./stats/types";

// Thin X API v2 client. Every call here costs money under pay-per-use pricing,
// so callers must reserve spend first. Tokens and post text are never logged.

const API = "https://api.x.com/2";
export const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
// follows.read is requested in case X gates connection_status behind it; nothing is written.
export const SCOPES = ["tweet.read", "users.read", "follows.read"];

export class XApiError extends Error {
  constructor(
    public status: number,
    public code: "rate_limited" | "unauthorized" | "forbidden" | "payment" | "bad_request" | "upstream",
  ) {
    super(`X API error ${status} (${code})`);
  }
}

function toError(status: number): XApiError {
  if (status === 429) return new XApiError(status, "rate_limited");
  if (status === 401) return new XApiError(status, "unauthorized");
  if (status === 402) return new XApiError(status, "payment");
  if (status === 403) return new XApiError(status, "forbidden");
  if (status === 400) return new XApiError(status, "bad_request");
  return new XApiError(status, "upstream");
}

async function getJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "User-Agent": "yapped/1.0" } });
  if (!res.ok) {
    console.warn(`[x-api] ${new URL(url).pathname.replace(/\d{5,}/g, ":id")} -> ${res.status}`);
    throw toError(res.status);
  }
  return (await res.json()) as T;
}

function basicAuth(cfg: AppConfig): string {
  return `Basic ${btoa(`${cfg.clientId}:${cfg.clientSecret ?? ""}`)}`;
}

export async function exchangeCode(cfg: AppConfig, code: string, verifier: string) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: cfg.callbackUrl,
    code_verifier: verifier,
    client_id: cfg.clientId ?? "",
  });
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (cfg.clientSecret) headers.Authorization = basicAuth(cfg);
  const res = await fetch(`${API}/oauth2/token`, { method: "POST", headers, body });
  if (!res.ok) {
    console.warn(`[x-api] token exchange -> ${res.status}`);
    throw toError(res.status);
  }
  const json = (await res.json()) as { access_token: string; expires_in?: number; scope?: string };
  return { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 7200) * 1000 - 60_000 };
}

export async function revokeToken(cfg: AppConfig, token: string): Promise<void> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
    if (cfg.clientSecret) headers.Authorization = basicAuth(cfg);
    await fetch(`${API}/oauth2/revoke`, {
      method: "POST",
      headers,
      body: new URLSearchParams({ token, token_type_hint: "access_token", client_id: cfg.clientId ?? "" }),
    });
  } catch {
    // Best effort: the token expires on its own within two hours.
  }
}

export async function getMe(token: string): Promise<ProfileLite> {
  const json = await getJson<{ data: ProfileLite }>(
    `${API}/users/me?user.fields=created_at,profile_image_url,public_metrics,verified`,
    token,
  );
  const d = json.data;
  return {
    id: d.id,
    name: d.name,
    username: d.username,
    profile_image_url: d.profile_image_url?.replace("_normal.", "_400x400."),
    created_at: d.created_at,
    verified: d.verified,
    public_metrics: {
      followers_count: d.public_metrics?.followers_count,
      following_count: d.public_metrics?.following_count,
      tweet_count: d.public_metrics?.tweet_count,
      like_count: d.public_metrics?.like_count,
      listed_count: d.public_metrics?.listed_count,
    },
  };
}

export type FollowCheck = "following" | "not_following" | "unknown";

/**
 * One user lookup with `connection_status`, which describes how the authenticated
 * user relates to the owner. Costs one user read instead of paging a following list.
 */
export async function checkFollow(token: string, owner: string): Promise<FollowCheck> {
  try {
    const json = await getJson<{ data?: { connection_status?: string[] } }>(
      `${API}/users/by/username/${encodeURIComponent(owner)}?user.fields=connection_status`,
      token,
    );
    if (!json.data) return "unknown";
    return json.data.connection_status?.includes("following") ? "following" : "not_following";
  } catch (err) {
    if (err instanceof XApiError && (err.code === "bad_request" || err.code === "forbidden")) return "unknown";
    throw err;
  }
}

const TWEET_FIELDS = "created_at,public_metrics,referenced_tweets,entities,in_reply_to_user_id,author_id,attachments";

/**
 * Fetches the authenticated user's posts for `year`, newest first, stopping at `cap`.
 * `userId` must come from the session (the token's own user), never from a request.
 */
export async function fetchYearPosts(
  token: string,
  userId: string,
  opts: { year: number; cap: number; includeReposts: boolean },
): Promise<{ posts: RawPost[]; capped: boolean }> {
  // Start 14h early so posts on Jan 1 in UTC+14 time zones are included; the engine filters by local year.
  const start = new Date(Date.UTC(opts.year, 0, 1) - 14 * 3_600_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const endMs = Math.min(Date.now() - 15_000, Date.UTC(opts.year + 1, 0, 1) + 14 * 3_600_000);
  const end = new Date(endMs).toISOString().replace(/\.\d{3}Z$/, "Z");
  const posts: RawPost[] = [];
  let next: string | undefined;
  let capped = false;

  for (let page = 0; page < 40; page++) {
    const remaining = opts.cap - posts.length;
    const params = new URLSearchParams({
      max_results: String(Math.min(100, Math.max(5, remaining))),
      start_time: start,
      end_time: end,
      "tweet.fields": TWEET_FIELDS,
    });
    if (!opts.includeReposts) params.set("exclude", "retweets");
    if (next) params.set("pagination_token", next);

    const json = await getJson<{ data?: RawPost[]; meta?: { next_token?: string; result_count?: number } }>(
      `${API}/users/${encodeURIComponent(userId)}/tweets?${params}`,
      token,
    );
    const data = json.data ?? [];
    const take = data.slice(0, remaining);
    posts.push(...take);
    next = json.meta?.next_token;
    if (posts.length >= opts.cap) {
      capped = data.length > take.length || Boolean(next);
      break;
    }
    if (!next) break;
  }
  return { posts, capped };
}
