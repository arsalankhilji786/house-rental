const rupees = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});
const dateTime = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

export const formatPKR = (amount: number) => `Rs ${rupees.format(amount)}`;
export const formatNumber = (n: number) => rupees.format(n);
export const formatDate = (d: Date | string) => date.format(new Date(d));
export const formatDateTime = (d: Date | string) => dateTime.format(new Date(d));

export const mediaUrl = (key: string) => `/api/media/${key}`;

/** Only allow redirects back into this site. */
export function safeNextPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string") return fallback;
  return /^\/(?![/\\])[^\\\s]*$/.test(next) ? next : fallback;
}
