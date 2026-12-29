const CANCELLATION_WINDOW_MS = 24 * 60 * 60 * 1000;

export function canCancelViewingAt(startAt: Date, now = new Date()): boolean {
  return startAt.getTime() - now.getTime() >= CANCELLATION_WINDOW_MS;
}
