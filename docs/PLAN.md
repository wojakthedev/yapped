# Yapped: plan, assumptions and owner checklist

## Plan (as built)

1. Stats engine first, with tests: timezone-aware months/hours, streaks, top post, words (EN/Urdu/Roman Urdu/Hindi stopwords), hashtags, mentions, personality rules, honest fun fact.
2. Server: X OAuth 2.0 PKCE, encrypted session, follow check via `connection_status`, capped post fetch, D1 cache + rate limits + spend guard, delete endpoint.
3. Design system from the references: grainy mesh gradients (6 light themes + a Spotify-style dark theme for night owls), speech-bubble titles, tickets, glossy number chips, stickers, bursts, spinning badges.
4. 8 cards + story viewer (progress bars, tap/hold/swipe/keys, auto-advance, reduced motion), PNG/zip export, share intent, theme picker (English only).
5. Landing, follow gate, loading screen, privacy, terms, icons, OG image.
6. Deploy to Cloudflare Workers with OpenNext + D1.

## Assumptions

- "Year" = calendar `WRAP_YEAR` (2026) in the visitor's own timezone, up to today.
- Reposts count toward "posts" (with a breakdown) because they're part of how people use X; set `INCLUDE_REPOSTS=false` to skip them (cheaper).
- Likes/views/replies received are summed over the user's own posts, quotes and replies, not reposts.
- Mentions are shown as `@handle` monogram chips (no profile pictures), because loading other users' pictures would need extra paid user reads.
- No percentile or "top x%" claims: we have no honest population data. A computed fun fact replaces it.
- English only (the Roman Urdu toggle was removed on request). Urdu/Roman Urdu stopwords stay so the word cloud filters them.
- The landing page and demo sit behind a "Follow to unlock" wall (honour step, `yp_follow` cookie). The real follow check still happens on the server after "Connect X".

## Open questions for the owner

1. **Budget.** Defaults are $25/day and $300/month with 500 posts per wrap (≈ $2.52 max per wrap). Is that the right risk level? Lowering `MAX_POSTS_PER_USER` to 200 roughly halves the cost per heavy user.
2. **Gate fallback.** If X stops returning `connection_status`, should the gate block (default) or let people through on trust (`FOLLOW_GATE_FALLBACK=honor`)?
3. **Domain.** Keep the `workers.dev` URL or attach a custom domain (and update `SITE_URL` + the X callback)?
4. **Brand.** Happy with "Yapped", or rename?
5. **Ads.** Which network, if any? It changes the privacy page and CSP.

## X developer policy risks (flagged)

- **Follow-gating.** X's rules prohibit incentivising follows in some contexts (the automation rules and the developer agreement restrict using the API to drive follower growth, and X Rules ban "follow-for-reward" schemes). A "follow to unlock" gate is a common pattern but could be judged an incentivised follow. Mitigations in this build: the follow is made by the user themselves on x.com via the official intent link (the app never follows on their behalf and doesn't request `follows.write`), and the gate can be turned off. If X objects, drop the gate or make it optional.
- **Trademark.** The site says "not affiliated with X Corp" in the footer, terms and gate. The X logo appears only on the "Follow" button, as a reference to the service. Don't use the X logo as your own branding.
- **Use case declaration.** Describe the app honestly in the Developer Console (read-only, user's own data, stats deleted after 24h).
- **Data retention.** X's developer terms require deleting content when users revoke access or delete posts. Yapped never stores raw posts, caches derived stats for 24h only and revokes tokens right away, which keeps this simple.
- **Rate limits.** Per-user endpoint limits apply to each visitor's token; heavy launch traffic may hit app-level limits. The app shows a "try again in a bit" screen for 429s.

## Owner manual checklist

- [ ] Create the X Developer App (OAuth 2.0, confidential client, Read permission), add callback `https://<your-domain>/api/auth/callback`, website, privacy and terms URLs.
- [ ] Add X API credits and set a **spending limit** in the Developer Console.
- [x] First deploy: live on Cloudflare Pages at https://yapped-1z6.pages.dev (D1 migration applied, SESSION_SECRET set).
- [ ] Set `X_CLIENT_ID` and `X_CLIENT_SECRET` with `wrangler pages secret put … --project-name yapped` (README → Live deploy), then redeploy.
- [ ] Once the domain is final, add `SITE_URL` to `cf-pages/wrangler.jsonc` (not `pages/`, which Next.js reserves) vars and redeploy, so the X callback URL is fixed.
- [ ] Sign in with a test account that **doesn't** follow you → confirm the gate blocks, follow, "check again" → wrap loads.
- [ ] Sign in with a heavy-posting account → confirm the card footer says "Latest 500 posts · … · partial year" and the cost matches your expectations in the Developer Console usage page.
- [ ] Download a card and the zip on iPhone Safari and Android Chrome.
- [ ] Hit "Delete my data" → confirm you're signed out and the wrap is gone.
- [ ] Decide on the budget, gate fallback, domain and ads (open questions above).
- [ ] Consider the Workers Paid plan ($5/mo) before launch.
