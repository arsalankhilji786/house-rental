import { tooMany } from "./errors";

// In-memory fixed window. Fine for one server process.
// Running several instances? Replace the Map with Redis.
const windows = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  if (windows.size > 10_000) {
    for (const [k, w] of windows) if (w.resetAt < now) windows.delete(k);
  }
  const current = windows.get(key);
  if (!current || current.resetAt < now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (++current.count > limit) throw tooMany();
}
