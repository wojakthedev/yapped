// Shapes shared by the stats engine, the API and the story cards.

/** A post as returned by GET /2/users/:id/tweets, reduced to the fields we use. */
export interface RawPost {
  id: string;
  text: string;
  created_at: string;
  author_id?: string;
  in_reply_to_user_id?: string;
  conversation_id?: string;
  referenced_tweets?: { type: "retweeted" | "quoted" | "replied_to"; id: string }[];
  public_metrics?: {
    like_count?: number;
    retweet_count?: number;
    reply_count?: number;
    quote_count?: number;
    impression_count?: number;
    bookmark_count?: number;
  };
  entities?: {
    hashtags?: { tag: string }[];
    mentions?: { username: string }[];
    urls?: { url: string }[];
  };
  attachments?: { media_keys?: string[] };
}

export interface RawProfile {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string;
  created_at?: string;
  verified?: boolean;
  public_metrics?: {
    followers_count?: number;
    following_count?: number;
    tweet_count?: number;
    like_count?: number;
    listed_count?: number;
  };
}

export type PostKind = "original" | "reply" | "quote" | "repost";

export interface TopPost {
  id: string;
  text: string;
  createdAt: string;
  likes: number;
  reposts: number;
  replies: number;
  quotes: number;
  views: number | null;
  url: string;
}

export interface Counted {
  text: string;
  count: number;
}

export type PersonalityId =
  | "night-owl"
  | "early-bird"
  | "reply-guy"
  | "thread-wizard"
  | "meme-lord"
  | "hot-take-machine"
  | "quote-sniper"
  | "repost-robot"
  | "hashtag-hustler"
  | "streak-demon"
  | "silent-observer"
  | "main-character";

export interface Personality {
  id: PersonalityId;
  title: string;
  line: string;
  /** Honest, stat-based reason this type was picked. */
  because: string;
}

export type RhythmId = "night-owl" | "early-bird" | "lunch-break" | "nine-to-five" | "golden-hour" | "prime-time" | "none";

/** Profile-only numbers for the free "Lite" wrap (no post reads needed). */
export interface LiteData {
  lifetimePosts: number;
  likesGiven: number;
  listed: number;
  daysOnX: number | null;
  postsPerDay: number | null;
  joinedYear: number | null;
  /** Followers per account followed. */
  ratio: number;
}

export interface WrapStats {
  version: 1;
  /** Present on a Lite wrap: built from the profile alone, so the post-based fields are empty. */
  lite?: LiteData;
  year: number;
  generatedAt: string;
  timezone: string;
  demo?: boolean;
  profile: {
    name: string;
    username: string;
    avatarUrl: string | null;
    joinedAt: string | null;
    accountAgeYears: number | null;
    followers: number;
    following: number;
    verified: boolean;
  };
  coverage: {
    fetched: number;
    cap: number;
    capped: boolean;
    from: string | null;
    to: string | null;
    repostsIncluded: boolean;
  };
  totals: {
    posts: number;
    originals: number;
    replies: number;
    quotes: number;
    reposts: number;
    likes: number;
    views: number;
    viewsCounted: number;
    repostsReceived: number;
    repliesReceived: number;
    words: number;
  };
  months: number[];
  busiestMonth: { index: number; count: number } | null;
  hours: number[];
  peakHour: { hour: number; count: number } | null;
  rhythm: { id: RhythmId; label: string };
  dayparts: { morning: number; afternoon: number; evening: number; night: number };
  streak: { days: number; from: string; to: string } | null;
  activeDays: number;
  topPost: TopPost | null;
  runnersUp: TopPost[];
  words: Counted[];
  hashtags: Counted[];
  mentions: Counted[];
  /** Top 10 authored posts by likes (optional: older cached wraps lack it). */
  mostLiked?: TopPost[];
  /** Top 10 authored posts with measured X API impressions. Omitted for archive wraps. */
  mostViewed?: TopPost[];
  /** Top 10 people you mentioned or replied to most. */
  circle?: Counted[];
  /** Where the posts came from: the X API, or the user's own archive read in their browser. */
  source?: "api" | "archive";
  personality: Personality;
  funFact: string;
}
