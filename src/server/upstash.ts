import "server-only";
import { Redis } from "@upstash/redis";

let client: Redis | null = null;
let warnedMissingConfiguration = false;

export function getUpstashRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim()
    || process.env.UPSTASHRADIS_KV_REST_API_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    || process.env.UPSTASHRADIS_KV_REST_API_TOKEN?.trim();

  if (!url && !token) {
    if (!warnedMissingConfiguration) {
      console.warn(
        "Upstash Redis is not configured; rate limits use PostgreSQL and search caching is bypassed.",
      );
      warnedMissingConfiguration = true;
    }
    return null;
  }

  if (!url || !token) {
    throw new Error("Both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required.");
  }

  return (client ??= new Redis({ url, token }));
}
