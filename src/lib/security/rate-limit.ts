export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface RateLimitBucket {
  timestamps: number[];
  expiresAt: number;
}

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, RateLimitBucket>();
let lastPruneAt = Date.now();

function pruneStaleBuckets(now: number) {
  if (now - lastPruneAt < 60_000) return;
  lastPruneAt = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.expiresAt <= now || bucket.timestamps.length === 0) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  pruneStaleBuckets(now);

  const windowStart = now - options.windowMs;
  const existing = buckets.get(key);
  const active = (existing?.timestamps ?? []).filter((ts) => ts > windowStart);
  const nextExpiresAt = Math.max(existing?.expiresAt ?? 0, now + options.windowMs);

  // Evict oldest bucket when at capacity and inserting a new key
  if (!existing && buckets.size >= MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey !== undefined) {
      buckets.delete(oldestKey);
    }
  }

  if (active.length >= options.maxRequests) {
    const oldest = active[0] ?? now;
    const resetAt = oldest + options.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    buckets.delete(key);
    buckets.set(key, { timestamps: active, expiresAt: nextExpiresAt });
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  active.push(now);
  buckets.delete(key);
  buckets.set(key, { timestamps: active, expiresAt: nextExpiresAt });

  const oldest = active[0] ?? now;
  const resetAt = oldest + options.windowMs;
  return {
    allowed: true,
    remaining: Math.max(0, options.maxRequests - active.length),
    resetAt,
    retryAfterSeconds: 0,
  };
}

export function clearRateLimitBuckets(): void {
  buckets.clear();
}
