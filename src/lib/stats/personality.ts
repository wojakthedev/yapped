import type { Personality, PersonalityId } from "./types";

/** Everything the rules engine looks at. All numbers come straight from the user's own posts. */
export interface PersonalitySignals {
  posts: number;
  authored: number;
  originals: number;
  replies: number;
  selfReplies: number;
  quotes: number;
  reposts: number;
  mediaOriginals: number;
  hashtagsUsed: number;
  nightShare: number;
  morningShare: number;
  streakDays: number;
}

interface TypeDef {
  title: string;
  line: string;
}

export const PERSONALITY_TYPES: Record<PersonalityId, TypeDef> = {
  "night-owl": { title: "Night Owl", line: "Your best ideas show up after midnight. So do your worst." },
  "early-bird": { title: "Early Bird", line: "Posting before the kettle even boils." },
  "reply-guy": { title: "Reply Guy", line: "Never met a thread they couldn't join." },
  "thread-wizard": { title: "Thread Wizard", line: "You don't post, you publish. 1/ ... 47/47." },
  "meme-lord": { title: "Meme Lord", line: "Speaks fluent reaction image." },
  "hot-take-machine": { title: "Hot Take Machine", line: "Opinions served hot. Context sold separately." },
  "quote-sniper": { title: "Quote Sniper", line: "Why reply when you can quote it and add commentary?" },
  "repost-robot": { title: "Repost Robot", line: "Ctrl+C, Ctrl+V, Ctrl+Repost. A curator at heart." },
  "hashtag-hustler": { title: "Hashtag Hustler", line: "#Blessed #Grinding #PleaseNotice" },
  "streak-demon": { title: "Streak Demon", line: "Hasn't skipped a day. The timeline fears you." },
  "silent-observer": { title: "Silent Observer", line: "Lurks in 4K. Posts in 144p." },
  "main-character": { title: "Main Character", line: "The timeline is a stage and you brought the spotlight." },
};

const pct = (n: number) => `${Math.round(n * 100)}%`;
const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

interface Rule {
  id: PersonalityId;
  /** Score >= 1 means the rule qualifies; higher wins. */
  score: (s: PersonalitySignals) => number;
  because: (s: PersonalitySignals) => string;
}

// Order matters only as a tie-breaker: earlier rules win equal scores.
const RULES: Rule[] = [
  {
    id: "streak-demon",
    score: (s) => s.streakDays / 21,
    because: (s) => `You posted ${s.streakDays} days in a row without a break.`,
  },
  {
    id: "thread-wizard",
    score: (s) => (s.selfReplies >= 6 ? share(s.selfReplies, s.authored) / 0.18 : 0),
    because: (s) => `${pct(share(s.selfReplies, s.authored))} of your posts continued your own threads.`,
  },
  {
    id: "reply-guy",
    score: (s) => share(s.replies - s.selfReplies, s.posts) / 0.5,
    because: (s) => `${pct(share(s.replies - s.selfReplies, s.posts))} of everything you posted was a reply to someone else.`,
  },
  {
    id: "quote-sniper",
    score: (s) => (s.quotes >= 8 ? share(s.quotes, s.posts) / 0.15 : 0),
    because: (s) => `You quoted other posts ${s.quotes} times.`,
  },
  {
    id: "repost-robot",
    score: (s) => share(s.reposts, s.posts) / 0.45,
    because: (s) => `${pct(share(s.reposts, s.posts))} of your activity was reposts.`,
  },
  {
    id: "meme-lord",
    score: (s) => (s.mediaOriginals >= 8 ? share(s.mediaOriginals, s.originals) / 0.45 : 0),
    because: (s) => `${pct(share(s.mediaOriginals, s.originals))} of your original posts came with media attached.`,
  },
  {
    id: "night-owl",
    score: (s) => s.nightShare / 0.35,
    because: (s) => `${pct(s.nightShare)} of your posts landed between 10 PM and 5 AM.`,
  },
  {
    id: "early-bird",
    score: (s) => s.morningShare / 0.3,
    because: (s) => `${pct(s.morningShare)} of your posts went out between 5 and 9 AM.`,
  },
  {
    id: "hashtag-hustler",
    score: (s) => (s.hashtagsUsed >= 10 ? share(s.hashtagsUsed, s.authored) / 0.8 : 0),
    because: (s) => `You used ${s.hashtagsUsed} hashtags across ${s.authored} posts.`,
  },
  {
    id: "hot-take-machine",
    score: (s) => (s.originals >= 20 ? share(s.originals, s.posts) / 0.45 : 0),
    because: (s) => `${pct(share(s.originals, s.posts))} of your activity was brand-new posts, not replies or reposts.`,
  },
];

export function pickPersonality(s: PersonalitySignals): Personality {
  if (s.posts < 15) {
    const def = PERSONALITY_TYPES["silent-observer"];
    return {
      id: "silent-observer",
      ...def,
      because: s.posts === 0 ? "We couldn't find any posts from you this year." : `Only ${s.posts} posts this year. Mysterious.`,
    };
  }

  let best: { rule: Rule; score: number } | null = null;
  for (const rule of RULES) {
    const score = rule.score(s);
    if (!Number.isFinite(score) || score < 1) continue;
    if (!best || score > best.score) best = { rule, score };
  }

  if (!best) {
    const def = PERSONALITY_TYPES["main-character"];
    return { id: "main-character", ...def, because: `${s.posts} posts, no single habit took over. Balanced, as all things should be.` };
  }
  const def = PERSONALITY_TYPES[best.rule.id];
  return { id: best.rule.id, ...def, because: best.rule.because(s) };
}
