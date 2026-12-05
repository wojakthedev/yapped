import { computeStats } from "./compute";
import { computeLite } from "./lite";
import type { RawPost, RawProfile, WrapStats } from "./types";

// Deterministic mock data for `?demo=1`: runs through the real stats engine,
// so the demo exercises exactly the same code path as a real wrap.

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORIGINALS = [
  "shipped a tiny side project at 2am and honestly it slaps. vibe coding is undefeated",
  "hot take: most AI wrappers are just a prompt and a gradient. still building one though",
  "the best debugging tool is still explaining the bug out loud to your cat",
  "new open-source model dropped and my laptop fan just filed a complaint",
  "bhai ye cursor wala autocomplete kuch zyada hi smart ho gaya hai",
  "reminder: ship ugly, fix later. nobody remembers v1",
  "built a full landing page in 40 minutes with Claude. design is my passion",
  "free AI tools thread for students, bookmark this one",
  "if your startup needs a 40 slide deck to explain, it needs a better idea",
  "chai + lofi + deploy friday. we live dangerously",
  "spent 3 hours automating a task that takes 5 minutes. worth it",
  "prompt engineering is just talking nicely to a very confident intern",
  "open source > closed source and it's not even close",
  "tried building an app with zero code today. it worked. i am now unemployed",
  "kal se pakka gym. aaj sirf deploy",
  "the timeline is wild today, everyone launching something",
  "learning in public is the cheat code nobody talks about",
  "design tip: add grain to everything. trust me",
  "new video is up: building an AI agent from scratch",
  "this model writes better commit messages than me",
];

const REPLIES = [
  "this is so underrated, thanks for sharing",
  "bhai sahi baat hai",
  "100% agree, ship it",
  "wait this actually works?",
  "saving this for later",
  "lmao the accuracy",
  "need a tutorial on this asap",
  "the vibe coding era is here",
  "facts. open source wins again",
  "great thread, learned a lot",
];

const TAGS = ["AI", "buildinpublic", "vibecoding", "opensource", "Claude", "100DaysOfCode"];
const FRIENDS = ["devwithsara", "pixelpusher_pk", "aiwithali", "shipfast_hira", "codecrumbs"];

export function demoPosts(year = 2026, now = new Date(`${year}-12-05T12:00:00Z`)): RawPost[] {
  const r = rng(2026);
  const posts: RawPost[] = [];
  const start = Date.UTC(year, 0, 1);
  const end = Math.min(now.getTime(), Date.UTC(year + 1, 0, 1));
  const span = end - start;
  const authorId = "demo-1";
  // Month weights: a big spike in October ("launch month").
  const monthWeight = [0.6, 0.7, 0.9, 0.8, 1.0, 0.9, 0.7, 0.8, 1.1, 1.9, 1.3, 0.6];
  let id = 1_000_000;
  for (let day = 0; day * 86_400_000 < span; day++) {
    const dayStart = start + day * 86_400_000;
    const month = new Date(dayStart).getUTCMonth();
    // A long streak in Sep-Oct, otherwise ~70% of days active.
    const inStreak = day >= 255 && day < 289;
    if (!inStreak && r() > 0.7) continue;
    const count = Math.round((0.5 + r() * 2.2) * monthWeight[month]);
    for (let i = 0; i < Math.max(inStreak ? 1 : 0, count); i++) {
      // Night-owl bias: lots of 22:00-02:00 (PKT, so subtract 5h for UTC).
      const roll = r() < 0.48 ? [22, 23, 0, 1, 2][Math.floor(r() * 5)] : 9 + Math.floor(r() * 13);
      // Keep streak days on the same local calendar day.
      const localHour = inStreak && i === 0 ? 21 : roll;
      const utcMs = dayStart + ((localHour - 5 + 24) % 24) * 3_600_000 + Math.floor(r() * 3_600_000);
      if (utcMs >= end) continue;
      const kindRoll = r();
      const pid = String(id++);
      const viral = r() < 0.03;
      const base = viral ? 400 + r() * 2200 : r() * 60;
      if (kindRoll < 0.38) {
        const text = REPLIES[Math.floor(r() * REPLIES.length)];
        const to = FRIENDS[Math.floor(r() * (FRIENDS.length + 2)) % FRIENDS.length];
        const self = r() < 0.15;
        posts.push({
          id: pid,
          author_id: authorId,
          text: self ? `2/ ${text}` : `@${to} ${text}`,
          created_at: new Date(utcMs).toISOString(),
          in_reply_to_user_id: self ? authorId : `u-${to}`,
          referenced_tweets: [{ type: "replied_to", id: String(id - 7) }],
          entities: self ? {} : { mentions: [{ username: to }] },
          public_metrics: { like_count: Math.round(base / 6), retweet_count: 0, reply_count: Math.round(r() * 3), quote_count: 0, impression_count: Math.round(base * 9 + r() * 300) },
        });
      } else if (kindRoll < 0.5) {
        posts.push({
          id: pid,
          author_id: authorId,
          text: "RT @someone: a great post you liked",
          created_at: new Date(utcMs).toISOString(),
          referenced_tweets: [{ type: "retweeted", id: String(id - 3) }],
          public_metrics: { like_count: 0, retweet_count: 120, reply_count: 0, quote_count: 0 },
        });
      } else if (kindRoll < 0.58) {
        posts.push({
          id: pid,
          author_id: authorId,
          text: "this is exactly what I was talking about last week",
          created_at: new Date(utcMs).toISOString(),
          referenced_tweets: [{ type: "quoted", id: String(id - 11) }],
          public_metrics: { like_count: Math.round(base / 2), retweet_count: Math.round(base / 30), reply_count: Math.round(base / 40), quote_count: 0, impression_count: Math.round(base * 40) },
        });
      } else {
        const text = ORIGINALS[Math.floor(r() * ORIGINALS.length)];
        const tag = r() < 0.25 ? TAGS[Math.floor(r() * TAGS.length)] : null;
        const mention = r() < 0.12 ? FRIENDS[Math.floor(r() * FRIENDS.length)] : null;
        const full = `${text}${mention ? ` cc @${mention}` : ""}${tag ? ` #${tag}` : ""}`;
        posts.push({
          id: pid,
          author_id: authorId,
          text: full,
          created_at: new Date(utcMs).toISOString(),
          entities: {
            ...(tag ? { hashtags: [{ tag }] } : {}),
            ...(mention ? { mentions: [{ username: mention }] } : {}),
          },
          attachments: r() < 0.3 ? { media_keys: ["m"] } : undefined,
          public_metrics: {
            like_count: Math.round(base),
            retweet_count: Math.round(base / 9),
            reply_count: Math.round(base / 14),
            quote_count: Math.round(base / 60),
            impression_count: Math.round(base * 55 + r() * 900),
          },
        });
      }
    }
  }
  // One clear top post.
  posts.push({
    id: "1999999",
    author_id: authorId,
    text: "You can now run a full open-source coding agent on an 8GB laptop. No API key, no cloud, no excuses. Here's the setup I use every day",
    created_at: new Date(Date.UTC(year, 9, 14, 17, 12)).toISOString(),
    public_metrics: { like_count: 4812, retweet_count: 912, reply_count: 233, quote_count: 71, impression_count: 612_408 },
    entities: { hashtags: [{ tag: "AI" }] },
  });
  return posts;
}

export const DEMO_PROFILE: RawProfile = {
  id: "demo-1",
  name: "Wojak",
  username: "WojakTheDev",
  created_at: "2019-03-14T10:00:00.000Z",
  verified: true,
  public_metrics: { followers_count: 18_420, following_count: 612, tweet_count: 9_310 },
};

export function demoStats(year = 2026): WrapStats {
  const now = new Date(`${year}-12-05T12:00:00Z`);
  const stats = computeStats({
    profile: DEMO_PROFILE,
    posts: demoPosts(year, now),
    year,
    timezone: "Asia/Karachi",
    cap: 2000,
    capped: false,
    repostsIncluded: true,
    now,
    avatarUrl: "/owner-avatar.jpg",
  });
  return { ...stats, demo: true };
}

/** Demo for the free Lite wrap: profile numbers only. */
export function demoLiteStats(year = 2026): WrapStats {
  const stats = computeLite({
    profile: { ...DEMO_PROFILE, public_metrics: { ...DEMO_PROFILE.public_metrics, like_count: 41_250, listed_count: 212 } },
    year,
    now: new Date(`${year}-12-05T12:00:00Z`),
    avatarUrl: "/owner-avatar.jpg",
  });
  return { ...stats, demo: true };
}
