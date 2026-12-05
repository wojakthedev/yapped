import { config, oauthCallbackUrl } from "@/lib/config";
import { resolveFollow } from "@/lib/follow";
import { clientIp, overLimit, redirectTo } from "@/lib/http";
import { takeOAuthPending, writeSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { exchangeCode, getMe, revokeToken, XApiError } from "@/lib/x-api";

export const dynamic = "force-dynamic";

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function GET(req: Request) {
  const cfg = config();
  const params = new URL(req.url).searchParams;
  const pending = await takeOAuthPending();

  if (params.get("error")) return redirectTo("/start?error=denied");
  const code = params.get("code");
  const state = params.get("state");
  if (!pending || !code || !state || !timingSafeEqual(state, pending.s)) return redirectTo("/start?error=state");
  if (await overLimit(`callback:ip:${clientIp(req)}`, 20, 600)) return redirectTo("/start?error=rate_limited");

  const store = getStore();
  if (cfg.isProd && !store.durable) return redirectTo("/start?error=not_configured");
  // One user read for /users/me. The follow check reserves its own spend.
  if (!(await store.reserveSpend(cfg.priceUserMicros, cfg.dailyBudgetMicros, cfg.monthlyBudgetMicros))) {
    return redirectTo("/start?error=capacity");
  }

  let token: string;
  let expiresAt: number;
  try {
    ({ token, expiresAt } = await exchangeCode({ ...cfg, callbackUrl: await oauthCallbackUrl() }, code, pending.v));
  } catch {
    await store.refundSpend(cfg.priceUserMicros);
    return redirectTo("/start?error=oauth");
  }

  try {
    const me = await getMe(token);
    const follow = await resolveFollow(token, me.id, me.username);
    if (follow === "capacity") {
      await revokeToken(cfg, token);
      return redirectTo("/start?error=capacity");
    }
    await writeSession({ v: 1, uid: me.id, p: me, tok: token, exp: expiresAt, f: follow, fAt: Date.now(), iat: Date.now() });
    return redirectTo(follow === "no" ? "/start?status=not_following" : "/wrap");
  } catch (err) {
    await revokeToken(cfg, token);
    const code = err instanceof XApiError ? err.code : "upstream";
    return redirectTo(`/start?error=${code === "rate_limited" ? "rate_limited" : code === "payment" ? "capacity" : "x_error"}`);
  }
}
