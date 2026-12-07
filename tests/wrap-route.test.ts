import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/wrap/route";
import { MemoryStore } from "@/lib/store";
import { userKey } from "@/lib/crypto";
import type { Session } from "@/lib/session";
import { fetchYearPosts, revokeToken, XApiError } from "@/lib/x-api";
import type { RawPost } from "@/lib/stats/types";

const { cfg, readSession, writeSession, getStore } = vi.hoisted(() => ({
  cfg: {
    siteUrl: "https://yapped.test",
    year: 2026,
    wrapMode: "full",
    isProd: false,
    perUserDailyGenerations: 2,
    maxPosts: 5,
    pricePostMicros: 5_000,
    dailyBudgetMicros: 25_000_000,
    monthlyBudgetMicros: 300_000_000,
    includeReposts: true,
  },
  readSession: vi.fn(),
  writeSession: vi.fn(),
  getStore: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/config", () => ({ config: () => cfg }));
vi.mock("@/lib/session", () => ({
  readSession,
  writeSession,
  sessionSecret: () => "test-secret",
  followPassed: (session: Session) => session.f === "ok" || session.f === "honor",
}));
vi.mock("@/lib/store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/store")>()),
  getStore,
}));
vi.mock("@/lib/x-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/x-api")>()),
  fetchYearPosts: vi.fn(),
  revokeToken: vi.fn(),
}));

const user: Session = {
  v: 1,
  uid: "42",
  p: { id: "42", name: "Tester", username: "tester" },
  tok: "visitor-token",
  exp: 0,
  f: "ok",
  iat: 0,
};

const posts: RawPost[] = [
  {
    id: "1",
    author_id: user.uid,
    text: "shipping shipping @friend",
    created_at: "2026-01-11T11:00:00Z",
    public_metrics: { like_count: 20, impression_count: 50 },
  },
  {
    id: "2",
    author_id: user.uid,
    text: "launch launch @friend",
    created_at: "2026-02-15T11:00:00Z",
    public_metrics: { like_count: 10, impression_count: 500 },
  },
];

function request() {
  return new Request(`${cfg.siteUrl}/api/wrap`, {
    method: "POST",
    headers: { origin: cfg.siteUrl, "content-type": "application/json" },
    body: JSON.stringify({ timezone: "Asia/Karachi", userId: "43", username: "another-user" }),
  });
}

let store: MemoryStore;
let key: string;
const fetchPosts = vi.mocked(fetchYearPosts);

beforeEach(async () => {
  vi.resetAllMocks();
  store = new MemoryStore();
  key = await userKey(user.uid, "test-secret");
  getStore.mockReturnValue(store);
  readSession.mockResolvedValue(user);
  fetchPosts.mockImplementation(async (_token, _uid, { onRead }) => {
    onRead?.(posts.length);
    return { posts, capped: false };
  });
});

describe("connected wrap", () => {
  it("generates a full wrap from the signed-in account and ranks views independently of likes", async () => {
    await store.putStats(key, JSON.stringify({ year: cfg.year, lite: {} }), 60);
    const refund = vi.spyOn(store, "refundSpend");
    const res = await POST(request());

    expect(res.status).toBe(200);
    const { stats, cached } = await res.json();
    expect(cached).toBe(false);
    expect(stats).toMatchObject({
      source: "api",
      timezone: "Asia/Karachi",
      totals: { posts: 2, likes: 30, views: 550 },
      mostLiked: [{ id: "1" }, { id: "2" }],
      mostViewed: [{ id: "2", views: 500 }, { id: "1", views: 50 }],
      circle: [{ text: "@friend", count: 2 }],
    });
    expect(stats.lite).toBeUndefined();
    expect(fetchPosts).toHaveBeenCalledWith("visitor-token", "42", expect.objectContaining({
      year: cfg.year,
      cap: cfg.maxPosts,
      includeReposts: true,
      timezone: "Asia/Karachi",
    }));
    expect(refund).toHaveBeenCalledWith(15_000);
    expect(revokeToken).toHaveBeenCalledWith(cfg, "visitor-token");
    expect(writeSession).toHaveBeenCalledWith(expect.objectContaining({ uid: "42" }));
    expect(writeSession.mock.calls[0][0]).not.toHaveProperty("tok");
  });

  it("returns a compatible full wrap from cache after the token is revoked", async () => {
    const stats = { year: cfg.year, source: "api", mostViewed: [] };
    await store.putStats(key, JSON.stringify(stats), 60);
    readSession.mockResolvedValue({ ...user, tok: undefined });

    const res = await POST(request());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ stats, cached: true });
    expect(fetchPosts).not.toHaveBeenCalled();
  });

  it.each([
    { year: cfg.year, lite: {} },
    { year: cfg.year, source: "api" },
    { year: cfg.year - 1, source: "api", mostViewed: [] },
  ])("asks to reconnect when a cached wrap is stale and there is no token (%o)", async (stats) => {
    await store.putStats(key, JSON.stringify(stats), 60);
    readSession.mockResolvedValue({ ...user, tok: undefined });

    const res = await POST(request());

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "reconnect" });
    expect(fetchPosts).not.toHaveBeenCalled();
  });

  it("retains the spend for fetched posts if a later X page fails", async () => {
    const refund = vi.spyOn(store, "refundSpend");
    fetchPosts.mockImplementationOnce(async (_token, _uid, { onRead }) => {
      onRead?.(2);
      throw new XApiError(429, "rate_limited");
    });

    const res = await POST(request());

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "x_rate_limited" });
    expect(refund).toHaveBeenCalledWith(15_000);
    expect(await store.getStats(key)).toBeNull();
  });
});
