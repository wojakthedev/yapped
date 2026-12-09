import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy", description: "What Yapped reads from X, what it keeps, and how to delete it." };

export default function PrivacyPage() {
  const cfg = config();
  return (
    <LegalPage title="Privacy, in plain words" kicker="The short version: we read, we count, we forget" updated="5 December 2026" theme="mint">
      <h2>What we read</h2>
      <p>When you connect X, you give Yapped read-only access with these permissions: <code>users.read</code>, <code>tweet.read</code> and <code>follows.read</code>. We use them to read:</p>
      <ul>
        <li>Your public profile: name, @username, profile picture, join date, follower and following counts and verified status.</li>
        <li>Your own posts from {cfg.year}, newest first, up to {cfg.maxPosts} posts: the text, the time, whether it was a reply, quote or repost, the hashtags and @mentions in it, and its public counts (likes, reposts, replies, quotes, views).</li>
        <li>Whether you follow @{cfg.ownerUsername}, which is how the free unlock works.</li>
      </ul>
      <p>
        We only ever read the account you signed in with. The server uses the user id that X attaches to your sign in, never a username typed into the site, so there is no way to make a wrap for someone else. We can&apos;t post, like, follow, read your DMs or change anything on your account.
      </p>

      <h2>What we keep, and for how long</h2>
      <ul>
        <li>
          <strong>Raw posts: never stored.</strong> They&apos;re processed in memory to count things up and then thrown away.
        </li>
        <li>
          <strong>Your computed wrap: 24 hours.</strong> This is the summary the cards show: totals, the monthly and hourly charts, your streak, your most used words, hashtags and mentioned accounts, your personality result, and the text and counts of your top post plus up to three runners up. It&apos;s cached so reloading doesn&apos;t cost another round of X API calls, then it&apos;s deleted.
        </li>
        <li>
          <strong>Follow check: up to 30 days.</strong> A note that the follow was confirmed, so you aren&apos;t asked again.
        </li>
        <li>
          <strong>Sign in cookie: up to 24 hours.</strong> An encrypted, http-only cookie holding your X user id and display name. Your X access token sits inside it only until your wrap is built, then we revoke the token with X and remove it.
        </li>
        <li>
          <strong>Follow cookie: 1 year.</strong> A plain cookie (<code>yp_follow=1</code>) that remembers you passed the &ldquo;Follow to unlock&rdquo; screen, so it doesn&apos;t show again. It holds nothing else. The &ldquo;follow me&rdquo; card stores when you closed it in your browser&apos;s local storage.
        </li>
        <li>
          <strong>Abuse protection: about an hour.</strong> Rate limit counters keyed by a one-way hash of your IP address or account id, which expire within the hour. We also keep a running total of what the site spends on the X API, with nothing about you in it.
        </li>
      </ul>
      <p>Stored records are keyed by a one-way keyed hash of your X user id, not the id itself. We don&apos;t sell or share any of it, and there are no third-party trackers or analytics on the site.</p>

      <h2>Deleting your data</h2>
      <p>
        Open your wrap and tap <strong>Delete my data</strong>. That removes your cached wrap and follow check, revokes your X token if we still hold it, and signs you out, right away. You can also remove Yapped from <a href="https://x.com/settings/connected_apps" target="_blank" rel="noopener noreferrer">X&apos;s connected apps settings</a> at any time.
      </p>

      <h2>Images you download</h2>
      <p>Card images are drawn in your own browser. They aren&apos;t uploaded to us. When you share on X we only open X&apos;s post composer with some text, and you attach the images yourself.</p>

      <h2>Ads</h2>
      <p>The site may show clearly marked ads on the landing and loading pages. Ads never appear on your story cards or in the images you download. If an ad partner is added, this page will be updated first to say who it is and what it collects.</p>

      <h2>Infrastructure</h2>
      <p>Yapped runs on Cloudflare Workers with a Cloudflare D1 database. X data is fetched through the official X API.</p>

      <h2>Contact</h2>
      <p>
        Questions or a deletion request: message{" "}
        <a href={`https://x.com/${cfg.ownerUsername}`} target="_blank" rel="noopener noreferrer">
          @{cfg.ownerUsername}
        </a>{" "}
        on X.
      </p>
    </LegalPage>
  );
}
