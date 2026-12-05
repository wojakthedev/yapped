import { config, oauthCallbackUrl } from "@/lib/config";
import { pkceChallenge, randomToken } from "@/lib/crypto";
import { clientIp, overLimit, redirectTo } from "@/lib/http";
import { sessionsEnabled, writeOAuthPending } from "@/lib/session";
import { AUTHORIZE_URL, SCOPES } from "@/lib/x-api";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const cfg = config();
  if (!cfg.clientId || !cfg.clientSecret || !sessionsEnabled()) return redirectTo("/start?error=not_configured");
  if (await overLimit(`login:ip:${clientIp(req)}`, 20, 600)) return redirectTo("/start?error=rate_limited");

  const state = randomToken(24);
  const verifier = randomToken(48);
  await writeOAuthPending({ s: state, v: verifier });

  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    redirect_uri: await oauthCallbackUrl(),
    scope: SCOPES.join(" "),
    state,
    code_challenge: await pkceChallenge(verifier),
    code_challenge_method: "S256",
  }).toString();
  return NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } });
}
