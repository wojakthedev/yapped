import "server-only";
import { config } from "./config";
import { userKey } from "./crypto";
import { sessionSecret, type FollowState } from "./session";
import { getStore } from "./store";
import { checkFollow, XApiError } from "./x-api";

const FOLLOW_CACHE_S = 30 * 24 * 60 * 60;

export type FollowOutcome = FollowState;

/**
 * Decides whether the user passes the follow gate. Runs the paid check at most once per
 * user (successes are cached for 30 days).
 */
export async function resolveFollow(token: string, uid: string, username: string): Promise<FollowOutcome> {
  const cfg = config();
  if (username.toLowerCase() === cfg.ownerUsername.toLowerCase()) return "ok";

  const store = getStore();
  const key = await userKey(uid, sessionSecret());
  if (await store.getFollowOk(key)) return "ok";

  let result: Awaited<ReturnType<typeof checkFollow>>;
  try {
    result = await checkFollow(token, cfg.ownerUsername);
  } catch (err) {
    // 402: the X account has no paid credits for this lookup. The site is meant to be free,
    // so let the user through on trust instead of blocking sign-in.
    if (err instanceof XApiError && err.code === "payment") return "honor";
    throw err;
  }
  if (result === "following") {
    await store.putFollowOk(key, FOLLOW_CACHE_S);
    return "ok";
  }
  if (result === "unknown") {
    // X did not tell us. Documented tradeoff: "honor" lets people through on trust,
    // "block" (default) keeps the gate closed.
    return cfg.followFallback === "honor" ? "honor" : "no";
  }
  return "no";
}
