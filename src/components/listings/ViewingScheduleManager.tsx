"use client";

import { useAction } from "../use-action";
import { api } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { ErrorNote } from "../ui";
import { ActionButton } from "../ActionButton";

type Request = {
  id: string;
  message: string | null;
  tenant: { fullName: string };
};
type Slot = {
  id: string;
  startAt: string;
  endAt: string;
  status: "available" | "requested" | "booked";
  requests: Request[];
};

export function ViewingScheduleManager({
  propertyId,
  slots,
  available,
}: {
  propertyId: string;
  slots: Slot[];
  available: boolean;
}) {
  const action = useAction();

  return (
    <section className="card viewing-manager">
      <h2>Viewing calendar</h2>
      <p className="muted">Add one-hour appointment times in Pakistan Standard Time. Tenants request a slot; you confirm it here.</p>
      {available ? (
        <form className="row-start" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const startAt = new FormData(form).get("startAt");
          if (typeof startAt !== "string") return;
          void action.run(
            () => api(`/api/properties/${propertyId}/viewing-slots`, "POST", { startAt }),
            () => form.reset(),
          );
        }}>
          <label className="field">
            <span className="field-label">Available date and time (PKT)</span>
            <input type="datetime-local" name="startAt" required />
          </label>
          <button className="button" disabled={action.busy}>Add time</button>
        </form>
      ) : <p className="note">Publish this listing before offering viewing times.</p>}
      <ErrorNote message={action.error} />
      {!slots.length ? (
        <p className="note">No upcoming viewing times. Publish the listing before adding slots.</p>
      ) : (
        <ul className="plain slot-manager-list">
          {slots.map((slot) => {
            const pending = slot.requests[0];
            return (
              <li key={slot.id} className="slot-manager-item">
                <div>
                  <strong>{formatDateTime(slot.startAt)} – {formatDateTime(slot.endAt)} PKT</strong>
                  <p className="muted">Status: {slot.status}</p>
                  {pending && (
                    <div className="viewing-request-note">
                      <strong>Requested by {pending.tenant.fullName}</strong>
                      {pending.message && <p>{pending.message}</p>}
                    </div>
                  )}
                </div>
                <div className="row-end">
                  {pending ? (
                    <>
                      <ActionButton url={`/api/viewing-requests/${pending.id}`} method="PATCH"
                        body={{ decision: "confirm" }}>Confirm</ActionButton>
                      <ActionButton url={`/api/viewing-requests/${pending.id}`} method="PATCH"
                        body={{ decision: "decline" }} variant="secondary">Decline</ActionButton>
                    </>
                  ) : slot.status === "available" ? (
                    <ActionButton url={`/api/properties/${propertyId}/viewing-slots/${slot.id}`}
                      method="DELETE" variant="secondary">Remove</ActionButton>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
