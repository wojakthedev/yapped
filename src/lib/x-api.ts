import "server-only";
import type { AppConfig } from "./config";
import type { ProfileLite } from "./session";
import { safeTimezone } from "./stats/compute";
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
const MIN_TIMELINE_PAGE_SIZE = 5;
const MAX_TIMELINE_PAGE_SIZE = 100;
const TIMELINE_HISTORY_LIMIT = 3200;
const MAX_TIMELINE_PAGES = 40;
const EARLIEST_TIMELINE_SECOND = Date.UTC(2010, 10, 6) / 1000;

interface TimelinePost extends RawPost {
  note_tweet?: { text: string; entities?: RawPost["entities"] };
  note_post?: TimelinePost["note_tweet"];
  referenced_posts?: RawPost["referenced_tweets"];
  public_metrics?: NonNullable<RawPost["public_metrics"]> & { repost_count?: number };
}

interface TimelinePage {
  data?: TimelinePost[];
  meta?: { next_token?: string; result_count?: number };
  errors?: { status?: number }[];
}

function normalizePost(post: TimelinePost): RawPost {
  const { note_tweet, note_post, referenced_posts, public_metrics, ...base } = post;
  const note = note_tweet ?? note_post;
  return {
    ...base,
    text: note?.text ?? post.text,
    entities: note ? note.entities : post.entities,
    referenced_tweets: post.referenced_tweets ?? referenced_posts,
    public_metrics: public_metrics && {
      ...public_metrics,
      retweet_count: public_metrics.retweet_count ?? public_metrics.repost_count,
    },
  };
}

function startOfYear(year: number, localYear: Intl.DateTimeFormat): number {
  const utcMidnight = Date.UTC(year, 0, 1) / 1000;
  let low = utcMidnight - 86_400;
  let high = utcMidnight + 86_400;
  // Locate the UTC second when Jan 1 begins in the viewer's time zone.
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (Number(localYear.format(middle * 1000)) < year) low = middle + 1;
    else high = middle;
  }
  return low;
}

const apiTimestamp = (second: number) => new Date(second * 1000).toISOString().replace(".000Z", "Z");

/**
 * Fetches the authenticated user's posts for `year`, newest first, stopping at `cap`.
 * `userId` must come from the session (the token's own user), never from a request.
 */
export async function fetchYearPosts(
  token: string,
  userId: string,
  opts: { year: number; timezone?: string; cap: number; includeReposts: boolean; onRead?: (count: number) => void },
): Promise<{ posts: RawPost[]; capped: boolean }> {
  const localYear = new Intl.DateTimeFormat("en-US", { timeZone: safeTimezone(opts.timezone), year: "numeric" });
  const start = startOfYear(opts.year, localYear);
  const end = Math.min(Math.floor(Date.now() / 1000) - 15, startOfYear(opts.year + 1, localYear));
  if (end <= start) return { posts: [], capped: false };
  if (end <= EARLIEST_TIMELINE_SECOND) return { posts: [], capped: true };

  const params = new URLSearchParams({
    start_time: apiTimestamp(Math.max(start, EARLIEST_TIMELINE_SECOND)),
    end_time: apiTimestamp(end),
    // X returns post impressions as part of public_metrics, including for older posts.
    "tweet.fields": `${TWEET_FIELDS},note_tweet`,
  });
  if (!opts.includeReposts) params.set("exclude", "retweets");

  const posts: RawPost[] = [];
  const seenTokens = new Set<string>();
  const cap = Math.min(opts.cap, TIMELINE_HISTORY_LIMIT);
  let remaining = cap;
  let capped = start < EARLIEST_TIMELINE_SECOND;
  let useLongText = true;

  for (let page = 0; page < MAX_TIMELINE_PAGES; page++) {
    if (remaining < MIN_TIMELINE_PAGE_SIZE) return { posts, capped: true };

    // Leave room for a valid last page if a full page would leave fewer than five reads.
    const pageSize = remaining > MAX_TIMELINE_PAGE_SIZE && remaining < MAX_TIMELINE_PAGE_SIZE + MIN_TIMELINE_PAGE_SIZE
      ? remaining - MIN_TIMELINE_PAGE_SIZE
      : Math.min(MAX_TIMELINE_PAGE_SIZE, remaining);
    params.set("max_results", String(pageSize));

    const url = `${API}/users/${encodeURIComponent(userId)}/tweets`;
    let response: TimelinePage;
    try {
      response = await getJson<TimelinePage>(`${url}?${params}`, token);
    } catch (err) {
      if (!useLongText || !(err instanceof XApiError) || err.code !== "bad_request") throw err;
      // Some X API clients receive a validation error for the optional long-text field.
      useLongText = false;
      params.set("tweet.fields", TWEET_FIELDS);
      response = await getJson<TimelinePage>(`${url}?${params}`, token);
    }

    const data = response.data ?? [];
    opts.onRead?.(data.length);
    if (data.length > pageSize) throw new XApiError(502, "upstream");
    if (response.errors?.length) {
      if (data.length === 0) throw toError(response.errors[0].status ?? 502);
      capped = true;
    }

    posts.push(...data.map(normalizePost));
    remaining -= data.length;
    const next = response.meta?.next_token;
    if (!next) return { posts, capped: capped || posts.length === TIMELINE_HISTORY_LIMIT };
    if (seenTokens.has(next)) return { posts, capped: true };
    seenTokens.add(next);
    params.set("pagination_token", next);
  }
  return { posts, capped: true };
}
