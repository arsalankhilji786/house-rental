import type { ListerRole } from "@/lib/constants";

/** Tells a tenant at a glance who they are dealing with. */
export function ListerBadge({ type, verified, agencyName }: {
  type: ListerRole; verified: boolean; agencyName?: string | null;
}) {
  if (!verified) return <span className="badge badge-none">Profile not verified</span>;
  const owner = type === "home_owner";
  return (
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
  );
}
