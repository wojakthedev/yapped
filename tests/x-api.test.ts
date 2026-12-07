import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchYearPosts } from "@/lib/x-api";

vi.mock("server-only", () => ({}));

const options = { year: 2025, timezone: "America/Los_Angeles", cap: 10, includeReposts: false };
const timelinePost = (id: number) => ({
  id: String(id),
  text: `Post ${id}`,
  created_at: "2025-08-03T21:00:00Z",
});

function mockFetch() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchYearPosts", () => {
  it("reads official impressions across pages using the viewer's year bounds", async () => {
    const fetch = mockFetch();
    fetch.mockResolvedValueOnce(Response.json({
      data: [{ ...timelinePost(1), public_metrics: { like_count: 4, impression_count: 0 } }],
      meta: { next_token: "next" },
    }));
    fetch.mockResolvedValueOnce(Response.json({
      data: [{
        ...timelinePost(2),
        note_tweet: { text: "Full text #long", entities: { hashtags: [{ tag: "long" }] } },
        public_metrics: { impression_count: 81 },
      }, timelinePost(3)],
    }));
    const onRead = vi.fn();

    const { posts, capped } = await fetchYearPosts("token", "123", { ...options, onRead });

    expect(capped).toBe(false);
    expect(posts.map((post) => post.public_metrics?.impression_count)).toEqual([0, 81, undefined]);
    expect(posts[1]).toMatchObject({ text: "Full text #long", entities: { hashtags: [{ tag: "long" }] } });
    expect(onRead.mock.calls).toEqual([[1], [2]]);
    const [url, init] = fetch.mock.calls[0];
    const first = new URL(String(url));
    expect(first.origin + first.pathname).toBe("https://api.x.com/2/users/123/tweets");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer token");
    expect(first.searchParams.get("tweet.fields")?.split(",")).toContain("public_metrics");
    expect(first.searchParams.get("start_time")).toBe("2025-01-01T08:00:00Z");
    expect(first.searchParams.get("end_time")).toBe("2026-01-01T08:00:00Z");
    expect(first.searchParams.get("exclude")).toBe("retweets");
    expect(new URL(String(fetch.mock.calls[1][0])).searchParams.get("pagination_token")).toBe("next");
  });

  it("leaves the year partial when the next X page could exceed the reserved post budget", async () => {
    const fetch = mockFetch();
    fetch.mockResolvedValueOnce(Response.json({
      data: Array.from({ length: 5 }, (_, id) => timelinePost(id)),
      meta: { next_token: "next" },
    }));

    const result = await fetchYearPosts("token", "123", { ...options, cap: 7 });

    expect(result.posts).toHaveLength(5);
    expect(result.capped).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("keeps official impressions when X rejects the optional long-text field", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = mockFetch();
    fetch.mockResolvedValueOnce(Response.json({}, { status: 400 }));
    fetch.mockResolvedValueOnce(Response.json({
      data: [{ ...timelinePost(1), public_metrics: { impression_count: 42, repost_count: 5 } }],
    }));
    const onRead = vi.fn();

    const { posts } = await fetchYearPosts("token", "123", { ...options, onRead });

    expect(posts[0].public_metrics).toMatchObject({ impression_count: 42, retweet_count: 5 });
    expect(onRead.mock.calls).toEqual([[1]]);
    const fallback = new URL(String(fetch.mock.calls[1][0])).searchParams.get("tweet.fields");
    expect(fallback?.split(",")).toContain("public_metrics");
    expect(fallback?.split(",")).not.toContain("note_tweet");
  });

  it("reports completed billable reads if a later page fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = mockFetch();
    fetch.mockResolvedValueOnce(Response.json({ data: [timelinePost(1)], meta: { next_token: "next" } }));
    fetch.mockResolvedValueOnce(Response.json({}, { status: 429 }));
    const onRead = vi.fn();

    await expect(fetchYearPosts("token", "123", { ...options, onRead })).rejects.toMatchObject({ code: "rate_limited" });
    expect(onRead.mock.calls).toEqual([[1]]);
  });
});
