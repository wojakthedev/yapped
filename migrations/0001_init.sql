-- Derived stats cache. Keys are HMAC hashes of the X user id, never the raw id.
CREATE TABLE IF NOT EXISTS stats_cache (
  user_key   TEXT PRIMARY KEY,
  payload    TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_stats_expires ON stats_cache (expires_at);

-- Successful follow verifications, so the paid check runs once per user.
CREATE TABLE IF NOT EXISTS follow_ok (
  user_key   TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);

-- Fixed-window rate limit counters.
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket     TEXT PRIMARY KEY,
  count      INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rl_expires ON rate_limits (expires_at);

-- Spend guard, in micro-dollars. period = 'd:YYYY-MM-DD' or 'm:YYYY-MM'.
CREATE TABLE IF NOT EXISTS spend (
  period TEXT PRIMARY KEY,
  micros INTEGER NOT NULL DEFAULT 0
);
