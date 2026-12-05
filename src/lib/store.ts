import "server-only";
import { cfEnv } from "./config";

// Persistence for derived stats, follow checks, rate limits and the spend guard.
// Production uses Cloudflare D1. Without a DB binding (unit tests, plain `next start`)
// an in-memory store is used, which is fine for demo mode but must never take real
// traffic: the API refuses paid calls when `store.durable` is false in production.

export interface Store {
  durable: boolean;
  getStats(key: string): Promise<string | null>;
  putStats(key: string, payload: string, ttlSeconds: number): Promise<void>;
  getFollowOk(key: string): Promise<boolean>;
  putFollowOk(key: string, ttlSeconds: number): Promise<void>;
  deleteUser(key: string): Promise<void>;
  /** Fixed-window counter. Returns the count after this hit. */
  hit(bucket: string, windowSeconds: number): Promise<number>;
  /** Atomically reserves spend against daily and monthly budgets. false = over budget. */
  reserveSpend(micros: number, dailyLimit: number, monthlyLimit: number): Promise<boolean>;
  refundSpend(micros: number): Promise<void>;
}

const now = () => Math.floor(Date.now() / 1000);
const periods = (d = new Date()) => {
  const iso = d.toISOString();
  return { day: `d:${iso.slice(0, 10)}`, month: `m:${iso.slice(0, 7)}` };
};

class D1Store implements Store {
  durable = true;
  constructor(private db: D1Database) {}

  async getStats(key: string) {
    const row = await this.db
      .prepare("SELECT payload FROM stats_cache WHERE user_key = ? AND expires_at > ?")
      .bind(key, now())
      .first<{ payload: string }>();
    return row?.payload ?? null;
  }

  async putStats(key: string, payload: string, ttl: number) {
    await this.db.batch([
      this.db
        .prepare("INSERT INTO stats_cache (user_key, payload, expires_at) VALUES (?, ?, ?) ON CONFLICT(user_key) DO UPDATE SET payload = excluded.payload, expires_at = excluded.expires_at")
        .bind(key, payload, now() + ttl),
      // Opportunistic cleanup so expired rows never linger.
      this.db.prepare("DELETE FROM stats_cache WHERE expires_at <= ?").bind(now()),
      this.db.prepare("DELETE FROM rate_limits WHERE expires_at <= ?").bind(now()),
      this.db.prepare("DELETE FROM follow_ok WHERE expires_at <= ?").bind(now()),
    ]);
  }

  async getFollowOk(key: string) {
    const row = await this.db.prepare("SELECT 1 AS ok FROM follow_ok WHERE user_key = ? AND expires_at > ?").bind(key, now()).first();
    return Boolean(row);
  }

  async putFollowOk(key: string, ttl: number) {
    await this.db
      .prepare("INSERT INTO follow_ok (user_key, expires_at) VALUES (?, ?) ON CONFLICT(user_key) DO UPDATE SET expires_at = excluded.expires_at")
      .bind(key, now() + ttl)
      .run();
  }

  async deleteUser(key: string) {
    await this.db.batch([
      this.db.prepare("DELETE FROM stats_cache WHERE user_key = ?").bind(key),
      this.db.prepare("DELETE FROM follow_ok WHERE user_key = ?").bind(key),
    ]);
  }

  async hit(bucket: string, windowSeconds: number) {
    const window = Math.floor(now() / windowSeconds);
    const row = await this.db
      .prepare("INSERT INTO rate_limits (bucket, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count = count + 1 RETURNING count")
      .bind(`${bucket}:${window}`, (window + 1) * windowSeconds)
      .first<{ count: number }>();
    return row?.count ?? 1;
  }

  async reserveSpend(micros: number, dailyLimit: number, monthlyLimit: number) {
    const { day, month } = periods();
    await this.db.batch([
      this.db.prepare("INSERT INTO spend (period, micros) VALUES (?, 0) ON CONFLICT(period) DO NOTHING").bind(day),
      this.db.prepare("INSERT INTO spend (period, micros) VALUES (?, 0) ON CONFLICT(period) DO NOTHING").bind(month),
    ]);
    const d = await this.db
      .prepare("UPDATE spend SET micros = micros + ? WHERE period = ? AND micros + ? <= ?")
      .bind(micros, day, micros, dailyLimit)
      .run();
    if (!d.meta.changes) return false;
    const m = await this.db
      .prepare("UPDATE spend SET micros = micros + ? WHERE period = ? AND micros + ? <= ?")
      .bind(micros, month, micros, monthlyLimit)
      .run();
    if (!m.meta.changes) {
      await this.db.prepare("UPDATE spend SET micros = MAX(0, micros - ?) WHERE period = ?").bind(micros, day).run();
      return false;
    }
    return true;
  }

  async refundSpend(micros: number) {
    if (micros <= 0) return;
    const { day, month } = periods();
    await this.db.batch([
      this.db.prepare("UPDATE spend SET micros = MAX(0, micros - ?) WHERE period = ?").bind(micros, day),
      this.db.prepare("UPDATE spend SET micros = MAX(0, micros - ?) WHERE period = ?").bind(micros, month),
    ]);
  }
}

export class MemoryStore implements Store {
  durable = false;
  private kv = new Map<string, { v: string; exp: number }>();
  private counters = new Map<string, number>();
  private spend = new Map<string, number>();

  private get(key: string) {
    const e = this.kv.get(key);
    if (!e) return null;
    if (e.exp <= now()) {
      this.kv.delete(key);
      return null;
    }
    return e.v;
  }
  async getStats(key: string) {
    return this.get(`s:${key}`);
  }
  async putStats(key: string, payload: string, ttl: number) {
    this.kv.set(`s:${key}`, { v: payload, exp: now() + ttl });
  }
  async getFollowOk(key: string) {
    return this.get(`f:${key}`) !== null;
  }
  async putFollowOk(key: string, ttl: number) {
    this.kv.set(`f:${key}`, { v: "1", exp: now() + ttl });
  }
  async deleteUser(key: string) {
    this.kv.delete(`s:${key}`);
    this.kv.delete(`f:${key}`);
  }
  async hit(bucket: string, windowSeconds: number) {
    const k = `${bucket}:${Math.floor(now() / windowSeconds)}`;
    const c = (this.counters.get(k) ?? 0) + 1;
    this.counters.set(k, c);
    return c;
  }
  async reserveSpend(micros: number, dailyLimit: number, monthlyLimit: number) {
    const { day, month } = periods();
    const d = this.spend.get(day) ?? 0;
    const m = this.spend.get(month) ?? 0;
    if (d + micros > dailyLimit || m + micros > monthlyLimit) return false;
    this.spend.set(day, d + micros);
    this.spend.set(month, m + micros);
    return true;
  }
  async refundSpend(micros: number) {
    const { day, month } = periods();
    this.spend.set(day, Math.max(0, (this.spend.get(day) ?? 0) - micros));
    this.spend.set(month, Math.max(0, (this.spend.get(month) ?? 0) - micros));
  }
}

const globalForStore = globalThis as unknown as { __ypMemoryStore?: MemoryStore };

export function getStore(): Store {
  const db = cfEnv().DB;
  if (db) return new D1Store(db);
  globalForStore.__ypMemoryStore ??= new MemoryStore();
  return globalForStore.__ypMemoryStore;
}
