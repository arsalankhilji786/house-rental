import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { metric } from "@vercel/functions";
import { db } from "./db";
import { tooMany } from "./errors";
import { getUpstashRedis } from "./upstash";

const CLEANUP_BATCH_SIZE = 100;
const limiters = new Map<string, ReturnType<typeof createLimiter>>();

function createLimiter(limit: number, windowMs: number) {
  const redis = getUpstashRedis();
  if (!redis) throw new Error("Upstash Redis is required to create a Redis rate limiter.");

  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`),
    prefix: "basjao:api-rate-limit",
    analytics: false,
  });
}

async function rateLimitWithPostgres(keyHash: string, limit: number, windowMs: number) {
  const [result] = await db.$queryRaw<{ allowed: boolean }[]>`
    WITH expired AS (
      SELECT key_hash
        FROM api_rate_limits
       WHERE reset_at <= now() AND key_hash <> ${keyHash}
       ORDER BY reset_at
       LIMIT ${CLEANUP_BATCH_SIZE}
       FOR UPDATE SKIP LOCKED
    ),
    cleanup AS (
      DELETE FROM api_rate_limits AS limits
       USING expired
       WHERE limits.key_hash = expired.key_hash
    )
    INSERT INTO api_rate_limits (key_hash, request_count, reset_at)
    VALUES (${keyHash}, 1, now() + (${windowMs} * interval '1 millisecond'))
    ON CONFLICT (key_hash) DO UPDATE
      SET request_count = CASE
            WHEN api_rate_limits.reset_at <= now() THEN 1
            ELSE api_rate_limits.request_count + 1
          END,
          reset_at = CASE
            WHEN api_rate_limits.reset_at <= now() THEN EXCLUDED.reset_at
            ELSE api_rate_limits.reset_at
          END
    RETURNING request_count <= ${limit} AS allowed
  `;
  if (!result) throw new Error("The PostgreSQL rate limiter returned no result.");
  return result.allowed;
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  if (!key || !Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1) {
    throw new RangeError("Rate-limit key, limit, and window must be valid.");
  }

  const startedAt = performance.now();
  let outcome = "error";
  try {
    const keyHash = createHash("sha256").update(key).digest("hex");
    const redis = getUpstashRedis();
    let allowed: boolean;

    if (redis) {
      const limiterKey = `${limit}:${windowMs}`;
      let limiter = limiters.get(limiterKey);
      if (!limiter) {
        limiter = createLimiter(limit, windowMs);
        limiters.set(limiterKey, limiter);
      }
      ({ success: allowed } = await limiter.limit(keyHash));
    } else {
      allowed = await rateLimitWithPostgres(keyHash, limit, windowMs);
    }

    outcome = allowed ? "allowed" : "limited";
    if (!allowed) throw tooMany();
  } finally {
    metric("api.rate_limit", 1, { outcome });
    metric("api.rate_limit.duration_ms", performance.now() - startedAt, { outcome });
  }
}
