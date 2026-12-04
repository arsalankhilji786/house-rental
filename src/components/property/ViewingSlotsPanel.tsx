"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { useAction } from "../use-action";
import { ErrorNote } from "../ui";

type ViewingSlot = { id: string; startAt: string; endAt: string };

export function ViewingSlotsPanel({
  slots,
  canRequest,
  loginHref,
}: {
  slots: ViewingSlot[];
  canRequest: boolean;
  loginHref: string;
}) {
  const action = useAction();
  const [slotId, setSlotId] = useState(slots[0]?.id ?? "");
  const [sent, setSent] = useState(false);

  if (!slots.length) {
    return <p className="note">No viewing times are posted yet. You can message the lister to arrange one.</p>;
  }

  return (
    <section className="viewing-slots">
      <h2>Request a property viewing</h2>
      <p className="muted">Times are shown in Pakistan Standard Time. The lister confirms your request.</p>
      <ul className="slot-list">
        {slots.map((slot) => (
          <li key={slot.id}>
            <label>
              <input type="radio" name="viewingSlot" value={slot.id}
                checked={slotId === slot.id} onChange={() => setSlotId(slot.id)}
                disabled={!canRequest || sent} />
              <span>{formatDateTime(slot.startAt)} – {formatDateTime(slot.endAt)} PKT</span>
            </label>
          </li>
        ))}
      </ul>
      {sent ? (
        <p className="note note-good" role="status">Viewing requested. Check Viewings in your dashboard for the lister's response.</p>
      ) : canRequest ? (
        <form className="stack" onSubmit={(event) => {
          event.preventDefault();
          const message = new FormData(event.currentTarget).get("message");
          void action.run(
            () => api("/api/viewing-requests", "POST", { slotId, message }),
            () => setSent(true),
          );
        }}>
          <label className="field">
            <span className="field-label">Note for the lister (optional)</span>
            <textarea name="message" rows={2} maxLength={500} placeholder="Add a short note" />
          </label>
          <ErrorNote message={action.error} />
          <button className="button" disabled={action.busy || !slotId}>
            {action.busy ? "Requesting…" : "Request selected time"}
          </button>
        </form>
      ) : (
        <Link className="button" href={loginHref}>Sign in as a tenant to request</Link>
      )}
    </section>
  );
}
