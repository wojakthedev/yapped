# Yapped · your year on X, wrapped

A Spotify Wrapped / YouTube Recap style story for X accounts. Visitors follow **@WojakTheDev**, sign in with X (read-only), and get up to 10 full-screen story cards about their posting year, including their most liked and most viewed posts, busiest month, posting rhythm, vocabulary, circle, personality and summary. Download individual cards as 1080×1920 PNGs or the full story as a zip.

- **Stack:** Next.js 15 (App Router, TypeScript strict) · Tailwind v4 · Motion · OpenNext on Cloudflare Workers · Cloudflare D1
- **Demo without X:** open `/wrap?demo=1` (seeded mock data, no API calls)
- **Tests:** `npm test` (stats engine + personality rules)

> Name: the spec allowed a rename, so the brand is **Yapped** ("your year on X, yapped"). It's only used in `src/components/Logo.tsx`, page copy and `layout.tsx` metadata, so it's easy to change.

---

## How it works

```
/            landing (live demo cards, how it works, privacy promise)
/start       follow gate → "Follow @WojakTheDev" (intent link) → "Connect X to verify"
/api/auth/login      PKCE + state, redirect to X
/api/auth/callback   exchange code, read /2/users/me, check follow, set encrypted session cookie
/wrap        loading screen → POST /api/wrap → story viewer
/api/wrap    fetch this year's posts (capped), compute stats, cache 24h, revoke the X token
/api/data    DELETE: wipe cached stats + follow check, revoke token, sign out
/api/avatar  same-origin proxy for pbs.twimg.com profile images (so exports aren't tainted)
/privacy /terms
```

**Only the signed-in account is ever read.** Every X call uses the user id returned by `/2/users/me` for the token in the encrypted session. No route accepts a user id or username from the client.

**Follow check:** one `GET /2/users/by/username/WojakTheDev?user.fields=connection_status` with the visitor's token. If `connection_status` contains `following` they pass. A pass is remembered for 30 days (keyed by an HMAC of the user id). If X refuses to answer (400/403), `FOLLOW_GATE_FALLBACK` decides: `block` (default) or `honor`. The owner account always passes.

**Stats** (`src/lib/stats/compute.ts`) are computed in the visitor's own timezone (sent by the browser, validated with `Intl`). Personality is a small rules engine (`src/lib/stats/personality.ts`) that scores 10 archetypes against honest thresholds; fewer than 15 posts → *Silent Observer*, nothing strong → *Main Character*. There is no percentile ("top x% of posters") because we can't compute one honestly; a computed fun fact is shown instead.

Connected accounts get the full story by default in both Cloudflare configs. The most-viewed card ranks the signed-in user's posts by `public_metrics.impression_count` from the official X API. The archive flow runs in the browser and leaves out this card because X archives have no view counts. Visitors with a previous Lite wrap may need to reconnect because Yapped already revoked their token after generating it.

## X API costs (read this first)

X API access is now **pay-per-use**. As of December 2026 the published prices are:

| What | Price | Used for |
| --- | --- | --- |
| Post read | **$0.005 per post** | every post in the wrap |
| User read | **$0.010 per user** | `/2/users/me` at sign in, the follow check |
| Owned reads | $0.001 | **only** when the signed-in user is the developer app's owner, so not your visitors |

Requests for the same resource within a 24h UTC window are deduplicated (not billed twice), which X describes as a soft guarantee.

**So a wrap costs up to about $2.52** (500 posts × $0.005 + 2 user reads) for a heavy poster, about $1 for someone with 200 posts this year. Cached wraps (24h) and repeat follow checks cost nothing.

Built-in controls:

- `MAX_POSTS_PER_USER` (default **500**) hard cap on posts read per wrap. Card footers say "Latest 500 posts · … · partial year" when capped.
- `DAILY_BUDGET_USD` (default **$25**) and `MONTHLY_BUDGET_USD` (default **$300**). Before any paid call the server atomically reserves the worst case in D1, then refunds what wasn't used. When a budget is reached, new wraps are refused with a friendly "come back tomorrow" (the demo keeps working).
- `PER_USER_DAILY_GENERATIONS` (default 2) per X account per day, plus per-IP and per-user rate limits on every route.
- In production the site **fails closed**: no D1 binding → no paid calls.
- Also set a **spending limit in the X Developer Console** as a second line of defence.

With the defaults, $25/day covers roughly 10 maximum-size wraps or about 25 typical ones. Raise the budgets once you've seen real traffic, or lower `MAX_POSTS_PER_USER` (e.g. 200 → ≈ $1 per wrap) to serve more people.

## Setup

```bash
npm install                 # npm 11 may ask you to approve esbuild/workerd install scripts: `npm approve-scripts esbuild workerd`
cp .env.example .env.local  # fill in X_CLIENT_ID / X_CLIENT_SECRET / SESSION_SECRET for real sign in
npm run dev                 # http://localhost:3000, demo at /wrap?demo=1
npm test
```

`next dev` uses an in-memory store. To use the local D1 database instead: `npm run db:migrate:local` then run dev with `CF_DEV=1`.

### Create the X app

1. Go to the [X Developer Console](https://console.x.com) and create a Project + App.
2. **User authentication settings** → enable **OAuth 2.0**.
   - App type: **Web App, Automated App or Bot** (confidential client).
   - App permissions: **Read**.
   - Callback URI: `https://YOUR-DOMAIN/api/auth/callback` (and `http://localhost:3000/api/auth/callback` for dev). It must match exactly.
   - Website URL: `https://YOUR-DOMAIN`. Add the Privacy and Terms URLs (`/privacy`, `/terms`).
3. Copy the **OAuth 2.0 Client ID and Client Secret** (not the API key/secret).
4. Billing: add credits and set a **spending limit**.

Scopes requested: `tweet.read users.read follows.read` (no `offline.access`, so there's no refresh token; the access token is revoked right after the wrap is built).

### Environment

See `.env.example` for every variable with comments. Secrets (`X_CLIENT_SECRET`, `SESSION_SECRET`, and `X_CLIENT_ID` if you like) go in `wrangler secret put`; everything else is in `wrangler.jsonc` → `vars`. `NEXT_PUBLIC_*` values are baked in at build time.

## Deploy to Cloudflare

Needs a Cloudflare account. The Workers **Paid** plan ($5/mo) is recommended: the free plan's 10 ms CPU limit and 3 MB bundle limit are tight for a Next.js app.

```bash
npx wrangler login
npx wrangler d1 create yapped                 # copy the database_id into wrangler.jsonc (already done for the live one)
npm run db:migrate:remote                     # answer Y
npm run deploy                                # opennextjs-cloudflare build && deploy
node scripts/set-session-secret.mjs           # random 48-byte SESSION_SECRET, never printed
npx wrangler secret put X_CLIENT_ID
npx wrangler secret put X_CLIENT_SECRET
```

`SITE_URL` is optional: without it the site uses the request's own host (fine on `workers.dev`). Set it in `wrangler.jsonc` → `vars` once you have a final domain, so the X callback URL is fixed.

### Live deploy: Cloudflare Pages (https://yapped.site)

The live site runs on Cloudflare Pages in advanced mode: the OpenNext worker is bundled into `_worker.js` and the static files go to the CDN. This route avoids `workerd.exe` entirely, so it works on this Windows PC. Config: `cf-pages/wrangler.jsonc` (not `pages/`, which Next.js reserves) (same D1 database and vars).

```powershell
npm.cmd run pages:build                       # opennextjs-cloudflare build + scripts/pages-build.mjs → .pages/dist
cd cf-pages; npx.cmd wrangler pages deploy --project-name yapped --branch main --commit-dirty=true; cd ..
node scripts/set-session-secret.mjs --pages   # already done once
cd cf-pages; npx.cmd wrangler pages secret put X_CLIENT_ID --project-name yapped; cd ..
cd cf-pages; npx.cmd wrangler pages secret put X_CLIENT_SECRET --project-name yapped; cd ..
```

Pages applies new secrets on the **next** deployment, so deploy again after setting them. The X callback URL is `https://yapped.site/api/auth/callback`. `SITE_URL` is set in `cf-pages/wrangler.jsonc`; the old `yapped-1z6.pages.dev` address 301-redirects there (see `src/middleware.ts`).

**Windows note.** `opennextjs-cloudflare deploy` starts `workerd.exe` (the local Workers runtime) to read bindings. If Windows Smart App Control / Application Control blocks that binary (`spawn UNKNOWN`, or "An Application Control policy has blocked this file"), build normally and upload with wrangler directly. `OPEN_NEXT_DEPLOY` is the flag OpenNext itself sets when it calls wrangler, so wrangler doesn't hand the deploy back to OpenNext:

```powershell
npx.cmd opennextjs-cloudflare build
$env:OPEN_NEXT_DEPLOY = 'true'; npx.cmd wrangler deploy
```

This skips OpenNext's cache population step, which this app doesn't use (no incremental cache is configured). Or deploy from WSL / CI.

On Windows PowerShell use `npx.cmd` / `npm.cmd` if script execution is blocked. Custom domain: Workers → yapped → Settings → Domains & Routes. After changing the domain, update `SITE_URL` and the X callback URL.

`npm run preview` runs the production build locally in the Workers runtime (uses `.dev.vars`).

## Security notes

- Session: AES-256-GCM encrypted, `HttpOnly`, `Secure`, `SameSite=Lax`, `__Host-` cookie; 24h. OAuth state + PKCE verifier in a separate 10-minute single-use cookie; state compared in constant time.
- CSRF: every state-changing route is `POST`/`DELETE` and requires a same-origin `Origin` header. Redirects only go to fixed internal paths.
- CSP with per-request nonce (`strict-dynamic`), `frame-ancestors 'none'`, `object-src 'none'`, HSTS, nosniff, strict referrer and permissions policies (`src/middleware.ts`).
- Tokens and post text are never logged; X errors are logged as path + status only. D1 rows are keyed by HMAC of the user id; rate-limit buckets by HMAC of IP/user id.
- Raw posts are never stored. The cached wrap includes derived stats and the text and counts of ranked posts for 24h.
- The avatar proxy only fetches `https://pbs.twimg.com/profile_images/…` (or default images), ≤ 2 MB, `image/*`.

## Ads

`src/components/AdSlot.tsx` reserves three placements (landing mid, landing footer, loading screen). They render nothing unless `NEXT_PUBLIC_ADS_ENABLED=1`, and are never placed on story cards or in exports. No ad network is integrated; wire one in that component and update the privacy page and CSP when you do.

## Project map

```
src/lib/stats/        compute.ts, personality.ts, stopwords.ts (EN, Urdu, Roman Urdu, Hindi), demo.ts, types.ts
src/lib/              x-api.ts, session.ts, crypto.ts, store.ts (D1 + memory), follow.ts, http.ts, config.ts, themes.ts, copy.ts
src/components/story/ kit.tsx (frame, motion helpers), cards.tsx (full story), StoryViewer.tsx
src/components/       decor.tsx (stickers, chips, bursts), Logo.tsx, FollowGate.tsx, LoadingScreen.tsx, HeroCards.tsx
scripts/              gen-assets.mjs (icons + OG via satori/resvg), grain.py
migrations/           D1 schema
docs/PLAN.md          plan, assumptions, open questions, X policy risks, owner checklist
```

Regenerate icons and share images with `npm run assets` (needs Python + Pillow for the grain pass).
