import { pickPersonality } from "./personality";
import { isStopword } from "./stopwords";
import type { Counted, PostKind, RawPost, RawProfile, RhythmId, TopPost, WrapStats } from "./types";

export interface ComputeInput {
  profile: RawProfile;
  posts: RawPost[];
  year: number;
  timezone: string;
  cap: number;
  capped: boolean;
  repostsIncluded: boolean;
  now?: Date;
  avatarUrl?: string | null;
  source?: "api" | "archive";
}

// ---------- helpers ----------

export function classify(post: RawPost): PostKind {
  const refs = post.referenced_tweets ?? [];
  if (refs.some((r) => r.type === "retweeted")) return "repost";
  if (refs.some((r) => r.type === "replied_to")) return "reply";
  if (refs.some((r) => r.type === "quoted")) return "quote";
  return "original";
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();
function formatterFor(timezone: string): Intl.DateTimeFormat {
  let f = formatterCache.get(timezone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      hourCycle: "h23",
    });
    formatterCache.set(timezone, f);
  }
  return f;
}

export function safeTimezone(tz: string | null | undefined): string {
  if (!tz || tz.length > 64) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export interface LocalParts {
  year: number;
  month: number; // 0-11
  day: number;
  hour: number; // 0-23
  dayNumber: number; // days since epoch, in local calendar
  dayKey: string;
}

export function localParts(iso: string, timezone: string): LocalParts | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = formatterFor(timezone).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? NaN);
  const year = get("year");
  const month = get("month") - 1;
  const day = get("day");
  const hour = get("hour") % 24;
  if ([year, month, day, hour].some((n) => Number.isNaN(n))) return null;
  const dayNumber = Math.floor(Date.UTC(year, month, day) / 86_400_000);
  const dayKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, hour, dayNumber, dayKey };
}

const ENTITY_MAP: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
export function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITY_MAP[m] ?? m);
}

/** Text suitable for display on a card: entities decoded, trailing t.co links and leading reply mentions removed. */
export function displayText(text: string): string {
  return decodeEntities(text)
    .replace(/^(@\w{1,15}\s+)+/, "")
    .replace(/(\s*https:\/\/t\.co\/\w+)+\s*$/, "")
    .trim();
}

const URL_RE = /https?:\/\/\S+/g;
const MENTION_RE = /@\w{1,15}/g;
const HASHTAG_RE = /#[\p{L}\p{N}_]+/gu;
const WORD_RE = /[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu;
const LATIN_RE = /^[a-z'’-]+$/;

export function tokenize(text: string): string[] {
  const cleaned = decodeEntities(text).replace(URL_RE, " ").replace(MENTION_RE, " ").replace(HASHTAG_RE, " ");
  const out: string[] = [];
  for (const m of cleaned.matchAll(WORD_RE)) {
    const w = m[0].toLowerCase().replace(/['’-]+$/g, "").replace(/^['’-]+/g, "");
    if (!w) continue;
    const len = [...w].length;
    if (LATIN_RE.test(w) ? len < 3 : len < 2) continue;
    if (len > 24) continue;
    if (isStopword(w)) continue;
    // Words like "lolololol" or "hahahaha" are not interesting.
    if (/^(ha|he|lo|xd)+h?$/.test(w)) continue;
    out.push(w);
  }
  return out;
}

function countWords(text: string): number {
  const cleaned = decodeEntities(text).replace(URL_RE, " ").replace(MENTION_RE, " ");
  return cleaned.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu)?.length ?? 0;
}

function topCounted(map: Map<string, { display: string; count: number }>, limit: number, minCount = 1): Counted[] {
  return [...map.values()]
    .filter((v) => v.count >= minCount)
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, limit)
    .map((v) => ({ text: v.display, count: v.count }));
}

function bump(map: Map<string, { display: string; count: number }>, key: string, display: string) {
  const cur = map.get(key);
  if (cur) cur.count += 1;
  else map.set(key, { display, count: 1 });
}

export function longestStreak(dayNumbers: Iterable<number>): { days: number; start: number; end: number } | null {
  const days = [...new Set(dayNumbers)].sort((a, b) => a - b);
  if (days.length === 0) return null;
  let best = { days: 1, start: days[0], end: days[0] };
  let runStart = days[0];
  for (let i = 1; i < days.length; i++) {
    if (days[i] !== days[i - 1] + 1) runStart = days[i];
    const len = days[i] - runStart + 1;
    if (len > best.days) best = { days: len, start: runStart, end: days[i] };
  }
  return best;
}

const dayNumberToIso = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

export function rhythmFor(hour: number | null): { id: RhythmId; label: string } {
  if (hour === null) return { id: "none", label: "Off the Grid" };
  if (hour >= 22 || hour <= 4) return { id: "night-owl", label: "Night Owl" };
  if (hour <= 8) return { id: "early-bird", label: "Early Bird" };
  if (hour >= 12 && hour <= 13) return { id: "lunch-break", label: "Lunch Break Legend" };
  if (hour >= 20) return { id: "prime-time", label: "Prime Time Poster" };
  if (hour >= 17) return { id: "golden-hour", label: "Golden Hour Poster" };
  return { id: "nine-to-five", label: "Nine-to-Fiver" };
}

const metric = (p: RawPost, k: keyof NonNullable<RawPost["public_metrics"]>) => p.public_metrics?.[k] ?? 0;

function toTopPost(p: RawPost, username: string, views: number | null): TopPost {
  return {
    id: p.id,
    text: displayText(p.text).slice(0, 400),
    createdAt: p.created_at,
    likes: metric(p, "like_count"),
    reposts: metric(p, "retweet_count"),
    replies: metric(p, "reply_count"),
    quotes: metric(p, "quote_count"),
    views,
    url: `https://x.com/${username}/status/${p.id}`,
  };
}

export const fmt = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));

function funFactFor(s: {
  words: number;
  activeDays: number;
  replies: number;
  views: number;
  viewsCounted: number;
  dayOfYear: number;
}): string {
  if (s.words >= 1500) {
    const pages = Math.max(1, Math.round(s.words / 275));
    return `You typed about ${fmt(s.words)} words this year. That's roughly a ${pages}-page book.`;
  }
  if (s.views >= 10_000 && s.viewsCounted > 0) {
    return `Your posts with view counts were seen ${fmt(s.views)} times. That's ${fmt(s.views / s.viewsCounted)} views per measured post on average.`;
  }
  if (s.activeDays > 0) {
    return `You showed up on ${s.activeDays} of the ${s.dayOfYear} days so far this year.`;
  }
  if (s.replies > 0) return `You replied ${fmt(s.replies)} times. Somebody had to keep the conversation going.`;
  return "Quiet year on the timeline. Mysterious. Unbothered. Iconic.";
}

// ---------- main ----------

export function computeStats(input: ComputeInput): WrapStats {
  const { profile, year, cap, capped, repostsIncluded } = input;
  const source = input.source ?? "api";
  const timezone = safeTimezone(input.timezone);
  const now = input.now ?? new Date();
  const username = profile.username;
  const selfLower = username.toLowerCase();
  const viewsFor = (post: RawPost) => {
    const views = post.public_metrics?.impression_count;
    return source === "api" && typeof views === "number" && Number.isSafeInteger(views) && views >= 0 ? views : null;
  };

  const months = new Array<number>(12).fill(0);
  const hours = new Array<number>(24).fill(0);
  const dayparts = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  const days: number[] = [];
  const wordMap = new Map<string, { display: string; count: number }>();
  const tagMap = new Map<string, { display: string; count: number }>();
  const mentionMap = new Map<string, { display: string; count: number }>();

  let originals = 0, replies = 0, selfReplies = 0, quotes = 0, reposts = 0;
  let likes = 0, views = 0, repostsReceived = 0, repliesReceived = 0;
  let words = 0, mediaOriginals = 0, hashtagsUsed = 0;
  let nightPosts = 0, morningPosts = 0;
  let from: string | null = null, to: string | null = null;
  const authoredPosts: RawPost[] = [];
  const viewedPosts: { post: RawPost; views: number }[] = [];
  const seen = new Set<string>();

  for (const post of input.posts) {
    if (!post?.id || seen.has(post.id)) continue;
    const lp = localParts(post.created_at, timezone);
    if (!lp || lp.year !== year) continue;
    seen.add(post.id);

    const kind = classify(post);
    if (kind === "repost" && !repostsIncluded) continue;

    if (!from || post.created_at < from) from = post.created_at;
    if (!to || post.created_at > to) to = post.created_at;

    months[lp.month] += 1;
    hours[lp.hour] += 1;
    days.push(lp.dayNumber);
    if (lp.hour >= 22 || lp.hour <= 4) {
      dayparts.night += 1;
      nightPosts += 1;
    } else if (lp.hour <= 11) {
      dayparts.morning += 1;
      if (lp.hour >= 5 && lp.hour <= 8) morningPosts += 1;
    } else if (lp.hour <= 16) dayparts.afternoon += 1;
    else dayparts.evening += 1;

    if (kind === "repost") {
      reposts += 1;
      continue;
    }

    // Authored content: originals, replies and quotes.
    authoredPosts.push(post);
    if (kind === "original") {
      originals += 1;
      if ((post.attachments?.media_keys?.length ?? 0) > 0) mediaOriginals += 1;
    } else if (kind === "reply") {
      replies += 1;
      if (post.in_reply_to_user_id && post.author_id && post.in_reply_to_user_id === post.author_id) selfReplies += 1;
    } else quotes += 1;

    likes += metric(post, "like_count");
    repostsReceived += metric(post, "retweet_count");
    repliesReceived += metric(post, "reply_count");
    const v = viewsFor(post);
    if (v !== null) {
      views += v;
      viewedPosts.push({ post, views: v });
    }

    words += countWords(post.text);
    for (const w of tokenize(post.text)) bump(wordMap, w, w);

    const tags = post.entities?.hashtags?.map((h) => h.tag) ?? [...post.text.matchAll(HASHTAG_RE)].map((m) => m[0].slice(1));
    for (const t of tags) {
      hashtagsUsed += 1;
      bump(tagMap, t.toLowerCase(), `#${t}`);
    }

    const mentions = post.entities?.mentions?.map((m) => m.username) ?? [...post.text.matchAll(MENTION_RE)].map((m) => m[0].slice(1));
    for (const m of new Set(mentions.map((x) => x.toLowerCase()))) {
      if (m === selfLower) continue;
      const display = mentions.find((x) => x.toLowerCase() === m) ?? m;
      bump(mentionMap, m, `@${display}`);
    }
  }

  const posts = originals + replies + quotes + reposts;
  const authored = originals + replies + quotes;

  // Busiest month / peak hour
  const maxMonth = Math.max(...months);
  const busiestMonth = maxMonth > 0 ? { index: months.indexOf(maxMonth), count: maxMonth } : null;
  const maxHour = Math.max(...hours);
  const peakHour = maxHour > 0 ? { hour: hours.indexOf(maxHour), count: maxHour } : null;

  // Streaks
  const streakRaw = longestStreak(days);
  const streak = streakRaw ? { days: streakRaw.days, from: dayNumberToIso(streakRaw.start), to: dayNumberToIso(streakRaw.end) } : null;
  const activeDays = new Set(days).size;

  // Top posts: prefer standalone posts and quotes; fall back to replies.
  const standalone = authoredPosts.filter((p) => classify(p) !== "reply");
  const pool = standalone.length > 0 ? standalone : authoredPosts;
  const ranked = [...pool].sort(
    (a, b) =>
      metric(b, "like_count") - metric(a, "like_count") ||
      (viewsFor(b) ?? 0) - (viewsFor(a) ?? 0),
  );
  const topPostFor = (post: RawPost) => toTopPost(post, username, viewsFor(post));
  const topPost = ranked[0] ? topPostFor(ranked[0]) : null;
  const runnersUp = ranked.slice(1, 4).map(topPostFor);
  const mostViewed = viewedPosts
    .sort((a, b) => b.views - a.views || b.post.created_at.localeCompare(a.post.created_at))
    .slice(0, 10)
    .map(({ post, views }) => toTopPost(post, username, views));
  const viewsCounted = viewedPosts.length;

  // Words: prefer words used at least twice, unless the year was very quiet.
  let wordsTop = topCounted(wordMap, 30, 2);
  if (wordsTop.length < 6) wordsTop = topCounted(wordMap, 30, 1);

  // Account age
  const joinedAt = profile.created_at ?? null;
  const accountAgeYears = joinedAt
    ? Math.max(0, Math.floor(((now.getTime() - new Date(joinedAt).getTime()) / (365.25 * 86_400_000)) * 10) / 10)
    : null;

  const todayLocal = localParts(now.toISOString(), timezone);
  const dayOfYear =
    todayLocal && todayLocal.year === year
      ? todayLocal.dayNumber - Math.floor(Date.UTC(year, 0, 1) / 86_400_000) + 1
      : year % 4 === 0 ? 366 : 365;

  const personality = pickPersonality({
    posts,
    authored,
    originals,
    replies,
    selfReplies,
    quotes,
    reposts,
    mediaOriginals,
    hashtagsUsed,
    nightShare: posts > 0 ? nightPosts / posts : 0,
    morningShare: posts > 0 ? morningPosts / posts : 0,
    streakDays: streak?.days ?? 0,
  });

  return {
    version: 1,
    year,
    generatedAt: now.toISOString(),
    timezone,
    profile: {
      name: profile.name,
      username,
      avatarUrl: input.avatarUrl ?? profile.profile_image_url ?? null,
      joinedAt,
      accountAgeYears,
      followers: profile.public_metrics?.followers_count ?? 0,
      following: profile.public_metrics?.following_count ?? 0,
      verified: Boolean(profile.verified),
    },
    coverage: { fetched: input.posts.length, cap, capped, from, to, repostsIncluded },
    totals: { posts, originals, replies, quotes, reposts, likes, views, viewsCounted, repostsReceived, repliesReceived, words },
    months,
    busiestMonth,
    hours,
    peakHour,
    rhythm: rhythmFor(peakHour?.hour ?? null),
    dayparts,
    streak,
    activeDays,
    topPost,
    runnersUp,
    words: wordsTop,
    hashtags: topCounted(tagMap, 10),
    mentions: topCounted(mentionMap, 5),
    mostLiked: ranked.slice(0, 10).map(topPostFor),
    ...(source === "api" ? { mostViewed } : {}),
    circle: topCounted(mentionMap, 10),
    source,
    personality,
    funFact: funFactFor({ words, activeDays, replies, views, viewsCounted, dayOfYear }),
  };
}
