import { describe, expect, it } from "vitest";
import { pickPersonality, type PersonalitySignals, PERSONALITY_TYPES } from "@/lib/stats/personality";

const quiet: PersonalitySignals = {
  posts: 100,
  authored: 100,
  originals: 30,
  replies: 30,
  selfReplies: 0,
  quotes: 5,
  reposts: 35,
  mediaOriginals: 3,
  hashtagsUsed: 2,
  nightShare: 0.1,
  morningShare: 0.1,
  streakDays: 3,
};

describe("pickPersonality", () => {
  it("is a Silent Observer below 15 posts", () => {
    expect(pickPersonality({ ...quiet, posts: 4 }).id).toBe("silent-observer");
    expect(pickPersonality({ ...quiet, posts: 0 }).because).toMatch(/couldn't find any posts/);
  });

  it("falls back to Main Character when no habit dominates", () => {
    expect(pickPersonality(quiet).id).toBe("main-character");
  });

  it.each([
    [{ nightShare: 0.6 }, "night-owl"],
    [{ morningShare: 0.5 }, "early-bird"],
    [{ replies: 70, reposts: 0, originals: 25 }, "reply-guy"],
    [{ replies: 40, selfReplies: 30 }, "thread-wizard"],
    [{ originals: 40, mediaOriginals: 30 }, "meme-lord"],
    [{ quotes: 30 }, "quote-sniper"],
    [{ reposts: 70, replies: 10, originals: 15 }, "repost-robot"],
    [{ hashtagsUsed: 150 }, "hashtag-hustler"],
    [{ streakDays: 60 }, "streak-demon"],
    [{ originals: 70, replies: 10, reposts: 10 }, "hot-take-machine"],
  ] as const)("picks the right type for %o", (overrides, expected) => {
    const p = pickPersonality({ ...quiet, ...overrides });
    expect(p.id).toBe(expected);
    expect(p.title).toBe(PERSONALITY_TYPES[expected].title);
    expect(p.because.length).toBeGreaterThan(10);
  });

  it("picks the strongest signal when several qualify", () => {
    // Night share is 2.6x its threshold, replies only 1.2x.
    const p = pickPersonality({ ...quiet, nightShare: 0.9, replies: 60, reposts: 5 });
    expect(p.id).toBe("night-owl");
  });

  it("never invents numbers in its explanation", () => {
    const p = pickPersonality({ ...quiet, nightShare: 0.456 });
    expect(p.because).toContain("46%");
  });
});
