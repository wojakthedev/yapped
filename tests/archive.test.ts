import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readArchive } from "../src/lib/archive";
import { computeStats } from "../src/lib/stats/compute";

/** Minimal zip writer (deflate or store) so the reader is tested on a real zip layout. */
function makeZip(files: { name: string; data: string; store?: boolean }[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const raw = enc.encode(f.data);
    const body = f.store ? raw : new Uint8Array(deflateRawSync(raw));
    const method = f.store ? 0 : 8;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(8, method, true);
    lh.setUint32(18, body.length, true);
    lh.setUint32(22, raw.length, true);
    lh.setUint16(26, name.length, true);
    const local = new Uint8Array([...new Uint8Array(lh.buffer), ...name, ...body]);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(10, method, true);
    ch.setUint32(20, body.length, true);
    ch.setUint32(24, raw.length, true);
    ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    centrals.push(new Uint8Array([...new Uint8Array(ch.buffer), ...name]));
    locals.push(local);
    offset += local.length;
  }
  const cd = centrals.flatMap((c) => [...c]);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cd.length, true);
  end.setUint32(16, offset, true);
  return new Uint8Array([...locals.flatMap((l) => [...l]), ...cd, ...new Uint8Array(end.buffer)]);
}

const account = `window.YTD.account.part0 = [{"account":{"accountId":"42","username":"tester","createdAt":"2020-01-01T00:00:00.000Z","accountDisplayName":"Tester"}}]`;
const tweet = (id: string, text: string, date: string, likes: number, extra: Record<string, unknown> = {}) => ({
  tweet: { id_str: id, full_text: text, created_at: date, favorite_count: String(likes), retweet_count: "1", entities: { hashtags: [], user_mentions: [] }, ...extra },
});
const tweets =
  "window.YTD.tweets.part0 = " +
  JSON.stringify([
    tweet("1", "shipping a new side project today", "Wed Mar 04 10:00:00 +0000 2026", 120),
    tweet("2", "@alice totally agree", "Thu Mar 05 22:30:00 +0000 2026", 4, {
      in_reply_to_status_id_str: "99",
      in_reply_to_user_id_str: "7",
      entities: { hashtags: [], user_mentions: [{ screen_name: "alice" }] },
    }),
    tweet("3", "RT @bob: great thread", "Fri Mar 06 09:00:00 +0000 2026", 0),
    tweet("4", "old post from last year", "Sat Mar 01 09:00:00 +0000 2025", 999),
    tweet("5", "talking with @alice and @carol", "Sat Mar 07 12:00:00 +0000 2026", 55, {
      entities: { hashtags: [{ text: "build" }], user_mentions: [{ screen_name: "alice" }, { screen_name: "carol" }] },
    }),
  ]);

describe("readArchive", () => {
  it("reads account and tweets from a zip and skips other files", async () => {
    const zip = makeZip([
      { name: "data/account.js", data: account },
      { name: "data/tweets_media/abc.jpg", data: "binary", store: true },
      { name: "data/tweets.js", data: tweets },
    ]);
    const { account: acc, posts } = await readArchive(new File([zip], "twitter-archive.zip"));
    expect(acc).toEqual({ accountId: "42", username: "tester", createdAt: "2020-01-01T00:00:00.000Z", displayName: "Tester" });
    expect(posts).toHaveLength(5);
    expect(posts[1].referenced_tweets?.[0].type).toBe("replied_to");
    expect(posts[2].referenced_tweets?.[0].type).toBe("retweeted");

    const stats = computeStats({
      profile: { id: "42", name: "Tester", username: "tester" },
      posts,
      year: 2026,
      timezone: "UTC",
      cap: posts.length,
      capped: false,
      repostsIncluded: true,
      now: new Date("2026-12-01T00:00:00Z"),
      source: "archive",
    });
    expect(stats.totals.posts).toBe(4); // 2025 post dropped
    expect(stats.totals.reposts).toBe(1);
    expect(stats.mostLiked?.[0].likes).toBe(120);
    expect(stats.circle?.[0]).toEqual({ text: "@alice", count: 2 });
    expect(stats.source).toBe("archive");
  });

  it("rejects a zip without tweets", async () => {
    const zip = makeZip([{ name: "data/account.js", data: account }]);
    await expect(readArchive(new File([zip], "x.zip"))).rejects.toThrow(/no data\/tweets.js/);
  });

  it("rejects a non-zip", async () => {
    await expect(readArchive(new File(["hello"], "x.zip"))).rejects.toThrow(/isn't a zip/);
  });
});
