export const FLAG_REASON_WEIGHTS: Record<string, number> = {
  scam_or_fraud: 5,
  fake_listing: 4,
  already_rented: 3,
  wrong_lister_type: 2,
  abusive: 2,
  other: 1,
};

/** Priority score for a single flag. Higher score = appears earlier in the admin queue. */
export function flagPriorityScore(reason: string, reporterCount: number): number {
  const weight = FLAG_REASON_WEIGHTS[reason] ?? 1;
  return weight * 3 + Math.min(reporterCount, 5);
}
