import { config } from "@/lib/config";
import { userKey } from "@/lib/crypto";
import { clientIp, json, limit, sameOrigin } from "@/lib/http";
import { followPassed, readSession, sessionSecret, writeSession } from "@/lib/session";
import { computeStats, safeTimezone } from "@/lib/stats/compute";
import { computeLite } from "@/lib/stats/lite";
import type { WrapStats } from "@/lib/stats/types";
import { getStore } from "@/lib/store";
import { fetchYearPosts, revokeToken, XApiError } from "@/lib/x-api";

export const dynamic = "force-dynamic";

const STATS_TTL_S = 24 * 60 * 60;

function avatarPath(url: string | undefined): string | null {
  return url ? `/api/avatar?u=${encodeURIComponent(url)}` : null;
}

/**
 * Returns the signed-in user's wrap. Cached derived stats are served for 24 hours;
 * otherwise the user's own posts are fetched (capped), reduced to stats, and the
 * access token is revoked. Raw posts are never stored.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const cfg = config();
  const session = await readSession();
  if (!session) return json({ error: "signed_out" }, 401);
  if (!followPassed(session)) return json({ error: "not_following" }, 403);

  const ipLimited = await limit(`wrap:ip:${clientIp(req)}`, 30, 3600);
  if (ipLimited) return ipLimited;

  const store = getStore();
  const key = await userKey(session.uid, sessionSecret());
  const cached = await store.getStats(key);
  if (cached) {
    const stats = JSON.parse(cached) as WrapStats;
    const matchesMode = cfg.wrapMode === "lite"
      ? Boolean(stats.lite)
      : stats.source === "api" && Array.isArray(stats.mostViewed);
    if (stats.year === cfg.year && matchesMode) return json({ stats, cached: true });
  }

  if (!session.tok) return json({ error: "reconnect" }, 401);
  if (cfg.isProd && !store.durable) return json({ error: "not_configured" }, 503);

  // Lite mode: the profile we already read at sign-in is all we need, so no post reads and no spend.
  if (cfg.wrapMode === "lite") {
    const stats = computeLite({ profile: session.p, year: cfg.year, avatarUrl: avatarPath(session.p.profile_image_url) });
    await store.putStats(key, JSON.stringify(stats), STATS_TTL_S);
    await revokeToken(cfg, session.tok);
    const { tok: _tok, exp: _exp, ...rest } = session;
    await writeSession(rest);
    return json({ stats, cached: false });
  }

  const userLimited = await limit(`wrap:user:${session.uid}`, cfg.perUserDailyGenerations, 86_400);
  if (userLimited) return userLimited;

  let body: { timezone?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    // Empty body is fine.
  }
  const timezone = safeTimezone(typeof body.timezone === "string" ? body.timezone : "UTC");

  // Reserve the worst case up front; refund what we didn't use.
  const reserved = cfg.maxPosts * cfg.pricePostMicros;
  if (!(await store.reserveSpend(reserved, cfg.dailyBudgetMicros, cfg.monthlyBudgetMicros))) {
    return json({ error: "capacity" }, 503);
  }

  let postsRead = 0;
  try {
    const { posts, capped } = await fetchYearPosts(session.tok, session.uid, {
      year: cfg.year,
      cap: cfg.maxPosts,
      includeReposts: cfg.includeReposts,
      timezone,
      onRead: (count) => { postsRead += count; },
    });
    const stats = computeStats({
      profile: session.p,
      posts,
      year: cfg.year,
      timezone,
      cap: cfg.maxPosts,
      capped,
      repostsIncluded: cfg.includeReposts,
      avatarUrl: avatarPath(session.p.profile_image_url),
      source: "api",
    });
    await store.putStats(key, JSON.stringify(stats), STATS_TTL_S);

    // Done with the token: revoke it and drop it from the session.
    await revokeToken(cfg, session.tok);
    const { tok: _tok, exp: _exp, ...rest } = session;
    await writeSession(rest);

    return json({ stats, cached: false });
  } catch (err) {
    if (err instanceof XApiError) {
      if (err.code === "unauthorized") return json({ error: "reconnect" }, 401);
      if (err.code === "rate_limited") return json({ error: "x_rate_limited" }, 503);
      if (err.code === "payment") return json({ error: "capacity" }, 503);
    }
    console.warn("[wrap] generation failed");
    return json({ error: "x_error" }, 502);
  } finally {
    await store.refundSpend(Math.max(0, reserved - postsRead * cfg.pricePostMicros));
  }
}
