import type { ListerRole } from "@/lib/constants";

/** Tells a tenant at a glance who they are dealing with. */
export function ListerBadge({ type, verified, agencyName, hasPaidBadge }: {
  type: ListerRole; verified: boolean; agencyName?: string | null; hasPaidBadge?: boolean;
}) {
  if (!verified && !hasPaidBadge) return <span className="badge badge-none">Profile not verified</span>;
  const owner = type === "home_owner";
  return (
    <>
      <span className={`badge ${owner ? "badge-owner" : "badge-agent"}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        </svg>
        <span>
          <strong>{owner ? "Direct Owner" : "Real Estate Agent"}</strong>
          {!owner && <small>{agencyName ?? "Independent broker"}</small>}
          <small>Profile documents reviewed</small>
        </span>
      </span>
      {hasPaidBadge && (
        <span className="badge badge-premium">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 1l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 11.8 3.8 14l.8-4.7L1.2 6l4.7-.7z" fill="currentColor" />
          </svg>
          Premium Verified
        </span>
      )}
    </>
  );
}
