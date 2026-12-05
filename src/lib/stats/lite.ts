import type { LiteData, Personality, RawProfile, WrapStats } from "./types";

// The free "Lite" wrap: everything comes from GET /2/users/me (profile + public_metrics),
// so it needs no paid post reads. Post-based fields are left empty.

const DAY_MS = 86_400_000;

function pickVibe(l: LiteData, followers: number, following: number): Personality {
  const ppd = l.postsPerDay ?? 0;
  if (followers >= 1000 && l.ratio >= 10) {
    return { id: "main-character", title: "Main Character", line: "People follow you for the plot. You follow back selectively.", because: `${l.ratio.toFixed(1)} followers for every account you follow.` };
  }
  if (ppd >= 8) {
    return { id: "hot-take-machine", title: "Certified Yapper", line: "The timeline would be quieter without you. Not better, just quieter.", because: `${ppd.toFixed(1)} posts a day since you joined.` };
  }
  if (l.likesGiven >= Math.max(500, l.lifetimePosts * 3)) {
    return { id: "silent-observer", title: "Professional Liker", line: "You read everything and hand out likes like candy.", because: `${l.likesGiven.toLocaleString("en-US")} likes given vs ${l.lifetimePosts.toLocaleString("en-US")} posts.` };
  }
  if (following > Math.max(200, followers * 2)) {
    return { id: "reply-guy", title: "Community Builder", line: "You follow generously and show up for your people.", because: `You follow ${following.toLocaleString("en-US")} accounts.` };
  }
  return { id: "thread-wizard", title: "Steady Poster", line: "Not too loud, not too quiet. Consistently on the timeline.", because: `${ppd.toFixed(1)} posts a day since you joined.` };
}

export function computeLite(input: { profile: RawProfile; year: number; now?: Date; avatarUrl?: string | null }): WrapStats {
  const { profile, year } = input;
  const now = input.now ?? new Date();
  const m = profile.public_metrics ?? {};
  const followers = m.followers_count ?? 0;
  const following = m.following_count ?? 0;
  const joinedAt = profile.created_at ?? null;
  const joined = joinedAt ? new Date(joinedAt) : null;
  const daysOnX = joined ? Math.max(1, Math.floor((now.getTime() - joined.getTime()) / DAY_MS)) : null;
  const lifetimePosts = m.tweet_count ?? 0;

  const lite: LiteData = {
    lifetimePosts,
    likesGiven: m.like_count ?? 0,
    listed: m.listed_count ?? 0,
    daysOnX,
    postsPerDay: daysOnX ? Math.round((lifetimePosts / daysOnX) * 10) / 10 : null,
    joinedYear: joined ? joined.getUTCFullYear() : null,
    ratio: following > 0 ? Math.round((followers / following) * 10) / 10 : followers,
  };

  return {
    version: 1,
    year,
    generatedAt: now.toISOString(),
    timezone: "UTC",
    lite,
    profile: {
      name: profile.name,
      username: profile.username,
      avatarUrl: input.avatarUrl ?? profile.profile_image_url ?? null,
      joinedAt,
      accountAgeYears: daysOnX ? Math.floor((daysOnX / 365.25) * 10) / 10 : null,
      followers,
      following,
      verified: Boolean(profile.verified),
    },
    coverage: { fetched: 0, cap: 0, capped: false, from: null, to: null, repostsIncluded: false },
    totals: { posts: 0, originals: 0, replies: 0, quotes: 0, reposts: 0, likes: 0, views: 0, viewsCounted: 0, repostsReceived: 0, repliesReceived: 0, words: 0 },
    months: Array(12).fill(0),
    busiestMonth: null,
    hours: Array(24).fill(0),
    peakHour: null,
    rhythm: { id: "none", label: "" },
    dayparts: { morning: 0, afternoon: 0, evening: 0, night: 0 },
    streak: null,
    activeDays: 0,
    topPost: null,
    runnersUp: [],
    words: [],
    hashtags: [],
    mentions: [],
    personality: pickVibe(lite, followers, following),
    funFact: lite.postsPerDay !== null
      ? `That's about ${lite.postsPerDay} posts a day, every day, since ${lite.joinedYear}.`
      : "Your timeline, your rules.",
  };
}
