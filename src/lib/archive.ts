// Reads a user's own X data archive (the zip from Settings → Download an archive of your data)
// entirely in the browser. Only data/account.js and data/tweets*.js are read; media and every
// other file are skipped without being decompressed. Nothing here touches the network.

import type { RawPost } from "./stats/types";

export interface ArchiveAccount {
  accountId: string;
  username: string;
  createdAt?: string;
  displayName?: string;
}

export interface ArchiveData {
  account: ArchiveAccount | null;
  posts: RawPost[];
}

export class ArchiveError extends Error {
  constructor(
    public code: "not_zip" | "no_tweets" | "unsupported" | "parse",
    message: string,
  ) {
    super(message);
  }
}

const WANTED = /(?:^|\/)data\/(account|tweets?(?:-part\d+)?)\.js$/i;

interface Entry {
  name: string;
  method: number;
  compSize: number;
  localOffset: number;
}

async function bytes(file: Blob, start: number, end: number): Promise<DataView> {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

/** Reads the zip central directory (ZIP64 aware) without loading the whole archive. */
async function listEntries(file: Blob): Promise<Entry[]> {
  const tailLen = Math.min(file.size, 65_557);
  const tail = await bytes(file, file.size - tailLen, file.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ArchiveError("not_zip", "That file isn't a zip archive.");

  let count = tail.getUint16(eocd + 10, true);
  let cdSize = tail.getUint32(eocd + 12, true);
  let cdOffset = tail.getUint32(eocd + 16, true);

  // ZIP64: the locator sits right before the classic end record.
  if (cdOffset === 0xffffffff || count === 0xffff || cdSize === 0xffffffff) {
    const loc = eocd - 20;
    if (loc >= 0 && tail.getUint32(loc, true) === 0x07064b50) {
      const z64Offset = Number(tail.getBigUint64(loc + 8, true));
      const z = await bytes(file, z64Offset, z64Offset + 56);
      if (z.getUint32(0, true) !== 0x06064b50) throw new ArchiveError("not_zip", "Unreadable zip archive.");
      count = Number(z.getBigUint64(32, true));
      cdSize = Number(z.getBigUint64(40, true));
      cdOffset = Number(z.getBigUint64(48, true));
    }
  }

  const cd = await bytes(file, cdOffset, cdOffset + cdSize);
  const dec = new TextDecoder();
  const out: Entry[] = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cd.byteLength; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true);
    let compSize = cd.getUint32(p + 20, true);
    const uncompSize = cd.getUint32(p + 24, true);
    const nameLen = cd.getUint16(p + 28, true);
    const extraLen = cd.getUint16(p + 30, true);
    const commentLen = cd.getUint16(p + 32, true);
    let localOffset = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen));

    if (WANTED.test(name)) {
      // ZIP64 extra field (0x0001) holds the real sizes/offset when the classic ones are maxed out.
      let e = p + 46 + nameLen;
      const end = e + extraLen;
      while (e + 4 <= end) {
        const id = cd.getUint16(e, true);
        const size = cd.getUint16(e + 2, true);
        if (id === 0x0001) {
          let q = e + 4;
          if (uncompSize === 0xffffffff) q += 8;
          if (compSize === 0xffffffff) {
            compSize = Number(cd.getBigUint64(q, true));
            q += 8;
          }
          if (localOffset === 0xffffffff) localOffset = Number(cd.getBigUint64(q, true));
        }
        e += 4 + size;
      }
      out.push({ name, method, compSize, localOffset });
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function readEntry(file: Blob, e: Entry): Promise<string> {
  const head = await bytes(file, e.localOffset, e.localOffset + 30);
  if (head.getUint32(0, true) !== 0x04034b50) throw new ArchiveError("parse", "Corrupt zip entry.");
  const start = e.localOffset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const blob = file.slice(start, start + e.compSize);
  if (e.method === 0) return blob.text();
  if (e.method !== 8) throw new ArchiveError("unsupported", "This zip uses an unsupported compression method.");
  if (typeof DecompressionStream === "undefined") throw new ArchiveError("unsupported", "Your browser can't unzip files. Try a recent Chrome, Edge, Safari or Firefox.");
  const stream = blob.stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

/** The archive's .js files are `window.YTD.x.part0 = [...]`: drop the assignment and parse the JSON. */
function parseYtd(js: string): unknown[] {
  const i = js.indexOf("=");
  const json = JSON.parse(i >= 0 ? js.slice(i + 1) : js) as unknown;
  return Array.isArray(json) ? json : [];
}

interface ArchiveTweet {
  id_str?: string;
  id?: string;
  full_text?: string;
  created_at?: string;
  favorite_count?: string | number;
  retweet_count?: string | number;
  in_reply_to_status_id_str?: string;
  in_reply_to_user_id_str?: string;
  entities?: { hashtags?: { text: string }[]; user_mentions?: { screen_name: string }[]; media?: unknown[] };
  extended_entities?: { media?: unknown[] };
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function toRawPost(t: ArchiveTweet, accountId: string | undefined): RawPost | null {
  const id = t.id_str ?? t.id;
  const text = t.full_text ?? "";
  const date = t.created_at ? new Date(t.created_at) : null;
  if (!id || !date || Number.isNaN(date.getTime())) return null;
  const isRepost = /^RT @\w{1,15}:/.test(text);
  const refs: RawPost["referenced_tweets"] = isRepost
    ? [{ type: "retweeted", id: "" }]
    : t.in_reply_to_status_id_str
      ? [{ type: "replied_to", id: t.in_reply_to_status_id_str }]
      : undefined;
  const media = t.extended_entities?.media ?? t.entities?.media ?? [];
  return {
    id,
    text,
    created_at: date.toISOString(),
    author_id: accountId,
    in_reply_to_user_id: t.in_reply_to_user_id_str,
    referenced_tweets: refs,
    // The archive has likes and reposts per post, but no view or reply counts.
    public_metrics: isRepost ? {} : { like_count: num(t.favorite_count), retweet_count: num(t.retweet_count) },
    entities: {
      hashtags: (t.entities?.hashtags ?? []).map((h) => ({ tag: h.text })),
      mentions: (t.entities?.user_mentions ?? []).map((m) => ({ username: m.screen_name })),
    },
    attachments: media.length ? { media_keys: media.map((_, i) => `m${i}`) } : undefined,
  };
}

function accountFrom(rows: unknown[]): ArchiveAccount | null {
  const a = (rows[0] as { account?: Record<string, string> } | undefined)?.account;
  if (!a?.accountId || !a.username) return null;
  return { accountId: a.accountId, username: a.username, createdAt: a.createdAt, displayName: a.accountDisplayName };
}

function tweetsFrom(rows: unknown[], accountId: string | undefined): RawPost[] {
  const out: RawPost[] = [];
  for (const row of rows) {
    const t = (row as { tweet?: ArchiveTweet }).tweet ?? (row as ArchiveTweet);
    const p = toRawPost(t, accountId);
    if (p) out.push(p);
  }
  return out;
}

/** Reads the full archive .zip. account.js is required so the archive can be matched to the signed-in user. */
export async function readArchive(file: File): Promise<ArchiveData> {
  const entries = await listEntries(file);
  const accountEntry = entries.find((e) => /account\.js$/i.test(e.name));
  const tweetEntries = entries.filter((e) => /tweets?(?:-part\d+)?\.js$/i.test(e.name));
  if (tweetEntries.length === 0) throw new ArchiveError("no_tweets", "This zip doesn't look like an X archive (no data/tweets.js inside).");

  let account: ArchiveAccount | null = null;
  try {
    if (accountEntry) account = accountFrom(parseYtd(await readEntry(file, accountEntry)));
  } catch {
    account = null;
  }

  const posts: RawPost[] = [];
  for (const e of tweetEntries) {
    try {
      posts.push(...tweetsFrom(parseYtd(await readEntry(file, e)), account?.accountId));
    } catch (err) {
      if (err instanceof ArchiveError) throw err;
      throw new ArchiveError("parse", "Couldn't read the posts in this archive.");
    }
  }
  return { account, posts };
}
