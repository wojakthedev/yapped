import { describe, expect, it } from "vitest";
import { classify, computeStats, displayText, localParts, longestStreak, rhythmFor, safeTimezone, tokenize } from "@/lib/stats/compute";
import { demoStats } from "@/lib/stats/demo";
import type { RawPost, RawProfile } from "@/lib/stats/types";

const profile: RawProfile = {
  id: "42",
  name: "Test User",
  username: "tester",
  created_at: "2020-01-01T00:00:00.000Z",
  public_metrics: { followers_count: 100, following_count: 50 },
};

let n = 0;
function post(iso: string, extra: Partial<RawPost> = {}): RawPost {
  n += 1;
  return { id: String(n), author_id: "42", text: "hello world", created_at: iso, ...extra };
}

const base = { profile, year: 2026, timezone: "UTC", cap: 500, capped: false, repostsIncluded: true, now: new Date("2026-12-05T00:00:00Z") };

describe("classify", () => {
  it("detects each post kind", () => {
    expect(classify(post("2026-01-01T00:00:00Z"))).toBe("original");
    expect(classify(post("2026-01-01T00:00:00Z", { referenced_tweets: [{ type: "replied_to", id: "1" }] }))).toBe("reply");
    expect(classify(post("2026-01-01T00:00:00Z", { referenced_tweets: [{ type: "quoted", id: "1" }] }))).toBe("quote");
    expect(classify(post("2026-01-01T00:00:00Z", { referenced_tweets: [{ type: "retweeted", id: "1" }] }))).toBe("repost");
  });
});

describe("time helpers", () => {
  it("converts to the user's local time zone", () => {
    const lp = localParts("2026-03-01T20:30:00Z", "Asia/Karachi");
    expect(lp).toMatchObject({ year: 2026, month: 2, day: 2, hour: 1 });
  });
  it("falls back to UTC for unknown time zones", () => {
    expect(safeTimezone("Mars/Olympus")).toBe("UTC");
    expect(safeTimezone("Asia/Karachi")).toBe("Asia/Karachi");
  });
  it("finds the longest streak of consecutive days", () => {
    expect(longestStreak([1, 2, 3, 7, 8, 9, 10, 10, 20])).toEqual({ days: 4, start: 7, end: 10 });
    expect(longestStreak([])).toBeNull();
  });
  it("labels the posting rhythm", () => {
    expect(rhythmFor(23).id).toBe("night-owl");
    expect(rhythmFor(6).id).toBe("early-bird");
    expect(rhythmFor(12).id).toBe("lunch-break");
    expect(rhythmFor(10).id).toBe("nine-to-five");
    expect(rhythmFor(19).id).toBe("golden-hour");
    expect(rhythmFor(21).id).toBe("prime-time");
    expect(rhythmFor(null).id).toBe("none");
  });
});

describe("text", () => {
  it("strips stopwords, urls, mentions and hashtags (English, Roman Urdu, Urdu, Hindi)", () => {
    const words = tokenize("@bob the deploy is done https://t.co/abc #ship bhai ye deploy hai اور تعمیر और निर्माण");
    expect(words).toEqual(["deploy", "deploy", "تعمیر", "निर्माण"]);
  });
  it("cleans display text", () => {
    expect(displayText("@a @b hello &amp; welcome https://t.co/xyz")).toBe("hello & welcome");
  });
});

describe("computeStats", () => {
  it("handles an empty year gracefully", () => {
    const s = computeStats({ ...base, posts: [] });
    expect(s.totals.posts).toBe(0);
    expect(s.busiestMonth).toBeNull();
    expect(s.peakHour).toBeNull();
    expect(s.streak).toBeNull();
    expect(s.topPost).toBeNull();
    expect(s.personality.id).toBe("silent-observer");
    expect(s.funFact.length).toBeGreaterThan(10);
  });

  it("counts kinds, months, hours and engagement", () => {
    const posts = [
      post("2026-02-01T23:10:00Z", { public_metrics: { like_count: 10, impression_count: 100 } }),
      post("2026-02-02T23:20:00Z", { public_metrics: { like_count: 50, impression_count: 900 }, text: "big launch today" }),
      post("2026-02-03T08:00:00Z", { referenced_tweets: [{ type: "replied_to", id: "x" }], entities: { mentions: [{ username: "alice" }] } }),
      post("2026-05-03T08:00:00Z", { referenced_tweets: [{ type: "quoted", id: "x" }], public_metrics: { like_count: 5 } }),
      post("2026-05-04T08:00:00Z", { referenced_tweets: [{ type: "retweeted", id: "x" }], public_metrics: { like_count: 9999 } }),
      post("2025-12-31T10:00:00Z"), // previous year: ignored
    ];
    const s = computeStats({ ...base, posts });
    expect(s.totals).toMatchObject({ posts: 5, originals: 2, replies: 1, quotes: 1, reposts: 1, likes: 65, views: 1000, viewsCounted: 2 });
    expect(s.months[1]).toBe(3);
    expect(s.busiestMonth).toEqual({ index: 1, count: 3 });
    expect(s.hours[23]).toBe(2);
    expect(s.streak?.days).toBe(3);
    expect(s.topPost?.likes).toBe(50); // reposts never count as your top post
    expect(s.topPost?.url).toBe(`https://x.com/tester/status/${posts[1].id}`);
    expect(s.mentions[0]).toEqual({ text: "@alice", count: 1 });
  });

  it("can exclude reposts entirely", () => {
    const posts = [post("2026-05-04T08:00:00Z", { referenced_tweets: [{ type: "retweeted", id: "x" }] }), post("2026-05-04T09:00:00Z")];
    const s = computeStats({ ...base, posts, repostsIncluded: false });
    expect(s.totals.posts).toBe(1);
    expect(s.totals.reposts).toBe(0);
  });

  it("ignores duplicate post ids", () => {
    const p = post("2026-05-04T09:00:00Z");
    const s = computeStats({ ...base, posts: [p, p, p] });
    expect(s.totals.posts).toBe(1);
  });

  it("ranks own posts by measured impressions, independently of likes", () => {
    const popular = post("2026-06-01T09:00:00Z", { public_metrics: { like_count: 90, impression_count: 30 } });
    const reply = post("2026-06-01T10:00:00Z", {
      referenced_tweets: [{ type: "replied_to", id: "original" }],
      public_metrics: { like_count: 5, impression_count: 100 },
    });
    const repost = post("2026-06-01T11:00:00Z", {
      referenced_tweets: [{ type: "retweeted", id: "original" }],
      public_metrics: { impression_count: 9999 },
    });
    const unmeasured = post("2026-06-01T12:00:00Z", { public_metrics: { like_count: 40 } });
    const zero = post("2026-06-01T13:00:00Z", { public_metrics: { impression_count: 0 } });
    const previousYear = post("2025-12-31T13:00:00Z", { public_metrics: { impression_count: 1000 } });
    const stats = computeStats({ ...base, posts: [popular, reply, repost, unmeasured, zero, previousYear, reply] });

    expect(stats.mostLiked?.[0].id).toBe(popular.id);
    expect(stats.mostViewed?.map(({ id, views }) => [id, views])).toEqual([[reply.id, 100], [popular.id, 30], [zero.id, 0]]);
    expect(stats.totals).toMatchObject({ views: 130, viewsCounted: 3 });
  });

  it("leaves views unavailable when X did not report them or posts come from an archive", () => {
    const p = post("2026-06-01T09:00:00Z", { public_metrics: { impression_count: -1 } });
    expect(computeStats({ ...base, posts: [p] }).mostViewed).toEqual([]);

    const archive = computeStats({ ...base, source: "archive", posts: [{ ...p, public_metrics: { impression_count: 50 } }] });
    expect(archive.mostViewed).toBeUndefined();
    expect(archive.topPost?.views).toBeNull();
    expect(archive.totals).toMatchObject({ views: 0, viewsCounted: 0 });
  });

  it("never reports a percentile it cannot compute", () => {
    const s = demoStats();
    expect(s.funFact).not.toMatch(/top \d+%/i);
  });
});

describe("demo data", () => {
  it("produces a full, sensible wrap", () => {
    const s = demoStats();
    expect(s.demo).toBe(true);
    expect(s.totals.posts).toBeGreaterThan(300);
    expect(s.busiestMonth?.index).toBe(9);
    expect(s.topPost?.likes).toBe(4812);
    expect(s.mostViewed?.[0].views).toBe(612_408);
    expect(s.mostViewed).toHaveLength(10);
    expect(s.words.length).toBeGreaterThanOrEqual(10);
    expect(s.hashtags.length).toBeGreaterThan(0);
    expect(s.mentions.length).toBeGreaterThanOrEqual(3);
    expect(s.streak?.days).toBeGreaterThanOrEqual(30);
  });
});
