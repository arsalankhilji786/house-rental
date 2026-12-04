import type { VerificationStatus } from "@/lib/constants";
import type { getOverview } from "@/server/services/verification.service";
import { StatusPill } from "../ui";

type Overview = Awaited<ReturnType<typeof getOverview>>;

const MESSAGES: Record<VerificationStatus, string> = {
  unverified: "Upload the documents below to start your review.",
  pending: "An admin is reviewing your documents. You can prepare draft listings while you wait.",
  verified: "You are verified. Your listings can go live and show your badge.",
  rejected: "A document was not accepted. Read the reason below and upload a new one.",
};

export function VerificationTracker({ status, requirements }: {
  status: VerificationStatus; requirements: Overview["requirements"];
}) {
  // The last step shows whichever outcome applies.
  const end = status === "rejected" ? "Rejected" : "Verified";
  const steps = ["Unverified", "Pending review", end];
  const current = { unverified: 0, pending: 1, verified: 2, rejected: 2 }[status];

  return (
    <section className="card tracker">
      <ol className={`steps steps-${status}`}>
        {steps.map((step, i) => (
          <li key={step} aria-current={i === current ? "step" : undefined}
            className={i < current ? "done" : undefined}>
            {step}
          </li>
        ))}
      </ol>
      <p>{MESSAGES[status]}</p>
      <ul className="checklist">
        {requirements.map((r) => (
          <li key={r.title}>
            <div>
              <strong>{r.title}</strong>
              <span className="muted">{r.hint}</span>
              {r.reason && <span className="field-error">Admin note: {r.reason}</span>}
            </div>
            <StatusPill status={r.state} />
          </li>
        ))}
      </ul>
    </section>
  );
}
