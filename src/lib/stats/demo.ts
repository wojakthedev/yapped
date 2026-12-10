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

// The demo's circle: real accounts picked by the site owner, with their public X
// profile pictures, served through our own /api/avatar proxy so exports stay untainted.
// [handle, picture path under pbs.twimg.com/profile_images/ or null, mentions]
const DEMO_CIRCLE: [string, string | null, number][] = [
  ["sakatayasha", "2119862369618952192/socDfZAZ_200x200.jpg", 34],
  ["GMIDave", null, 31],
  ["ravikiran_dev7", "2097744382732705792/OXpPFAwv_200x200.jpg", 29],
  ["Israfilv2", "2124209595916967936/LhjiK6c1_200x200.jpg", 27],
  ["beingsalluu", "2126414468393705472/7T0rM8Q5_200x200.jpg", 25],
  ["notjazii", "2130259942456385538/BsQpwoFh_200x200.jpg", 23],
  ["CallMeCSZ", "2129270543706918912/2Qb-gkZw_200x200.jpg", 21],
  ["kaddisdeployed", "2054860366228725761/dTRRDv2s_200x200.jpg", 19],
  ["zazzy_stardust", "2105600532429877249/76cOV1SY_200x200.jpg", 17],
  ["27_bishal", "2129232247790374912/-BAAIhzO_200x200.jpg", 15],
  ["k2sbhai", "2124511392070049792/5AnG6l7T_200x200.jpg", 14],
  ["parves075", "2126694498973671424/YN5fH08i_200x200.jpg", 12],
  ["suraj_sharma14", "2079192339889938432/WEbyDq4I_200x200.jpg", 11],
  ["silkcompute", "2120217389878882305/Ehx1YaqN_200x200.jpg", 10],
  ["anya_yfa7", "2065370917098917888/UPo-dxfB_200x200.jpg", 10],
  ["pengsonal", "2120076320252289024/BILHm0DC_200x200.jpg", 9],
  ["AmbroseAbaasa", "2098537884915777536/B7UYHJOX_200x200.jpg", 9],
  ["0xhaziq", "2128054224101818368/Vzj8Qw6P_200x200.jpg", 8],
  ["hiarun02", "2111882693852229632/2o0V0KVs_200x200.jpg", 8],
  ["itsjdraven", "2124548669563412480/BU90eXnX_200x200.jpg", 8],
  ["chanduuu_cs", "2088702427671457792/O5xOi8aS_200x200.jpg", 7],
  ["runcrate", "2117585211441770496/9l_SJXwP_200x200.png", 7],
  ["dyfwsammy", "2128594224572407808/mzjicY30_200x200.jpg", 6],
  ["Haleeeemahh", "2097369816730320897/QM8IDmQs_200x200.jpg", 6],
  ["CodeWithAmann", "2109998553426984961/xJz5yaNw_200x200.jpg", 6],
  ["CryptoWithunter", "2128262428274356224/X3NIBe6G_200x200.jpg", 5],
  ["arifcreationai", "2117517376564645889/_KI6F_19_200x200.jpg", 5],
  ["tryfreepi", "2120199936956387328/vhd1VEIm_200x200.jpg", 5],
  ["zzaba_a", "2101771068541198336/scJ-rWUC_200x200.jpg", 4],
  ["iamaech_0", "2128241303473508352/GxVGSKof_200x200.jpg", 4],
  ["Goura_vk", "2079680334455873536/1abFH5xB_200x200.jpg", 4],
  ["cheaf25master", "2124151534703542272/KhVRskx8_200x200.jpg", 4],
  ["grok", "2057885623374290944/lmj0pawP_200x200.jpg", 3],
  ["heynoxyz", "2130692013104541696/maxgoko7_200x200.jpg", 3],
  ["ishuverse0", "2043371193928134656/YY8GRp49_200x200.jpg", 3],
  ["X", "1955359038532653056/OSHY3ewP_200x200.jpg", 3],
  ["vib3coded", "2093006364729659392/0EAnjDsN_200x200.jpg", 3],
  ["SileenTWeb3", "2130143080863199232/CxGypaD7_200x200.jpg", 2],
  ["NimraIq14378391", "2103513899610025984/s54FII-a_200x200.jpg", 2],
  ["yohakujpn", "2083104990667677696/7gP07-3Z_200x200.jpg", 2],
  ["GoogleLabs", "1792661411102863360/fzzB7K-f_200x200.png", 2],
  ["lenny_enderle", "2091971405562720256/ggUmrqIh_200x200.jpg", 2],
  ["neropursue", "2044050048720195584/2igILgnd_200x200.jpg", 2],
  ["MAXdeg0", "2120018662136373248/rkQ5dqj7_200x200.jpg", 2],
  ["ShazXcode", "2110973384930779136/_PvKNPls_200x200.jpg", 2],
  ["sashikantsingh_", "2045119687361744896/zNeRIAw6_200x200.jpg", 2],
  ["RushixWeb3", "2121596991709061120/FRUEPwj9_200x200.jpg", 2],
  ["Itstheanurag", "2056017187375296512/neIMK2M2_200x200.jpg", 2],
];

const demoCircle = () =>
  DEMO_CIRCLE.map(([handle, pic, count]) => ({
    text: `@${handle}`,
    count,
    avatarUrl: pic ? `/api/avatar?u=${encodeURIComponent(`https://pbs.twimg.com/profile_images/${pic}`)}` : null,
  }));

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
  return { ...stats, circle: demoCircle(), demo: true };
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
