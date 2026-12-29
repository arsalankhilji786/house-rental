import "server-only";
import { createHash } from "node:crypto";
import { metric } from "@vercel/functions";
import type { SearchFilters } from "./validation/schemas";
import { getUpstashRedis } from "./upstash";

const SEARCH_CACHE_VERSION_KEY = "basjao:public-property-search:version";
const SEARCH_CACHE_TTL_SECONDS = 30;

export async function withPublicPropertySearchCache<T>(
  filters: SearchFilters,
  load: () => Promise<T>,
  restore: (value: T) => T,
): Promise<T> {
  const startedAt = performance.now();
  let outcome = "error";
  const loadFromDatabase = async () => {
    try {
      return await load();
    } catch (error) {
      outcome = "database_error";
      throw error;
    }
  };

  try {
    let redis;
    try {
      redis = getUpstashRedis();
    } catch (error) {
      outcome = "configuration_error";
      console.error("Public property search cache configuration failed.", error);
      return await loadFromDatabase();
    }

    if (!redis) {
      outcome = "bypass";
      return await loadFromDatabase();
    }

    let version: string;
    try {
      version = String((await redis.get<string | number>(SEARCH_CACHE_VERSION_KEY)) ?? "0");
    } catch (error) {
      outcome = "read_error";
      console.error("Could not read the public property search cache version.", error);
      return await loadFromDatabase();
    }

    const normalizedFilters = { ...filters, amenities: [...filters.amenities].sort() };
    const filterHash = createHash("sha256").update(JSON.stringify(normalizedFilters)).digest("hex");
    const cacheKey = `basjao:public-property-search:v1:${version}:${filterHash}`;
    let cached: T | null;
    try {
      cached = await redis.get<T>(cacheKey);
    } catch (error) {
      outcome = "read_error";
      console.error("Could not read the public property search cache.", error);
      return await loadFromDatabase();
    }

    if (cached !== null) {
      try {
        const result = restore(cached);
        outcome = "hit";
        return result;
      } catch (error) {
        outcome = "invalid_entry";
        console.error("The public property search cache contained an invalid entry.", error);
        try {
          await redis.del(cacheKey);
        } catch (deleteError) {
          console.error("Could not remove the invalid public property search cache entry.", deleteError);
        }
      }
    }

    const result = await loadFromDatabase();

    try {
      await redis.set(cacheKey, result, { ex: SEARCH_CACHE_TTL_SECONDS });
      outcome = "miss";
    } catch (error) {
      outcome = "write_error";
      console.error("Could not write the public property search cache.", error);
    }
    return result;
  } finally {
    metric("property.search_cache", 1, { outcome });
    metric("property.search_cache.duration_ms", performance.now() - startedAt, { outcome });
  }
}

export async function invalidatePublicPropertySearchCache(): Promise<void> {
  const startedAt = performance.now();
  let outcome = "invalidated";

  try {
    const redis = getUpstashRedis();
    if (!redis) {
      outcome = "bypass";
      return;
    }
    await redis.incr(SEARCH_CACHE_VERSION_KEY);
  } catch (error) {
    outcome = "error";
    console.error("Could not invalidate the public property search cache.", error);
  } finally {
    metric("property.search_cache.invalidation", 1, { outcome });
    metric("property.search_cache.invalidation_duration_ms", performance.now() - startedAt, { outcome });
  }
}
