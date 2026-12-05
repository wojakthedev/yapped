import { describe, expect, it } from "vitest";
import { computeLite } from "../src/lib/stats/lite";

const profile = {
  id: "1",
  name: "Test",
  username: "test",
  created_at: "2020-01-01T00:00:00.000Z",
  public_metrics: { followers_count: 5000, following_count: 250, tweet_count: 7300, like_count: 20000, listed_count: 12 },
};

describe("computeLite", () => {
  it("derives lifetime numbers from the profile only", () => {
    const s = computeLite({ profile, year: 2026, now: new Date("2026-01-01T00:00:00.000Z") });
    expect(s.lite).toBeDefined();
    expect(s.lite!.lifetimePosts).toBe(7300);
    expect(s.lite!.likesGiven).toBe(20000);
    expect(s.lite!.listed).toBe(12);
    expect(s.lite!.daysOnX).toBe(2192);
    expect(s.lite!.postsPerDay).toBe(3.3);
    expect(s.lite!.ratio).toBe(20);
    expect(s.personality.id).toBe("main-character");
    expect(s.totals.posts).toBe(0);
    expect(s.topPost).toBeNull();
  });

  it("handles missing metrics", () => {
    const s = computeLite({ profile: { id: "2", name: "N", username: "n" }, year: 2026 });
    expect(s.lite!.postsPerDay).toBeNull();
    expect(s.lite!.ratio).toBe(0);
    expect(s.personality.title).toBeTruthy();
  });
});
