export const AVAILABILITY_CONFIRMATION_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export function needsAvailabilityConfirmation(lastConfirmedAt: Date | string, now = new Date()): boolean {
  const confirmedAt = new Date(lastConfirmedAt).getTime();
  if (!Number.isFinite(confirmedAt)) throw new RangeError("Availability confirmation date is invalid.");
  return now.getTime() - confirmedAt >= AVAILABILITY_CONFIRMATION_DAYS * DAY_MS;
}

export function isSampleListing(title: string): boolean {
  return title.startsWith("Sample - ");
}

export function isPlaceholderListing(title: string, area: string): boolean {
  const normalizedTitle = title.trim().toLowerCase();
  const normalizedArea = area.trim().toLowerCase();
  return (
    isSampleListing(title) ||
    normalizedTitle.includes("test test") ||
    normalizedTitle.includes("testt test") ||
    normalizedArea === "test test" ||
    normalizedArea.includes("testt test") ||
    normalizedArea === "sample area"
  );
}
