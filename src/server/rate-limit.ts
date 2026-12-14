import { createHash } from "node:crypto";
import { metric } from "@vercel/functions";
import { db } from "./db";
import { tooMany } from "./errors";

const CLEANUP_BATCH_SIZE = 100;

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  if (!key || !Number.isInteger(limit) || limit < 1 || !Number.isFinite(windowMs) || windowMs < 1) {
    throw new RangeError("Rate-limit key, limit, and window must be valid.");
  }

  const startedAt = performance.now();
  let outcome = "error";
  try {
    const keyHash = createHash("sha256").update(key).digest("hex");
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
    if (!result) throw new Error("The shared rate limiter returned no result.");
    outcome = result.allowed ? "allowed" : "limited";
    if (!result.allowed) throw tooMany();
  } finally {
    metric("api.rate_limit", 1, { outcome });
    metric("api.rate_limit.duration_ms", performance.now() - startedAt, { outcome });
  }
}
