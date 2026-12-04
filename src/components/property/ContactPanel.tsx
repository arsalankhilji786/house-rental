"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { ErrorNote } from "../ui";
import { useAction } from "../use-action";

interface Contact { fullName: string; agencyName: string | null; phone: string; email: string; whatsappUrl: string }

/** For signed-in tenants: contact details on request, plus the inquiry form. */
export function ContactPanel({ propertyId }: { propertyId: string }) {
  const reveal = useAction();
  const inquiry = useAction();
  const [contact, setContact] = useState<Contact | null>(null);
  const [sent, setSent] = useState(false);

  return (
    <div className="stack">
      {contact ? (
        <dl className="contact">
          <dt>Name</dt><dd>{contact.fullName}</dd>
          <dt>Phone</dt><dd><a href={`tel:${contact.phone}`}>{contact.phone}</a></dd>
          <dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd>
        </dl>
      ) : (
        <button type="button" className="button button-secondary" disabled={reveal.busy}
          onClick={() => reveal.run(
            () => api<Contact>(`/api/properties/${propertyId}/contact`, "POST"), setContact)}>
          Show contact details
        </button>
      )}
      {contact && (
        <a className="button button-whatsapp" href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer">
          Chat on WhatsApp
        </a>
      )}
      <ErrorNote message={reveal.error} />

      {sent ? (
        <p className="note note-good" role="status">
          Message sent. Replies appear under <a href="/dashboard/inquiries">Messages</a>.
        </p>
      ) : (
        <form className="stack" onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          inquiry.run(
            () => api("/api/inquiries", "POST", {
              propertyId,
              message: form.get("message"),
              contactShared: form.has("contactShared"),
            }),
            () => setSent(true),
          );
        }}>
          <label className="field">
            <span className="field-label">Message to the lister</span>
            <textarea name="message" rows={4} required minLength={5} maxLength={2000}
              defaultValue="Hello, is this home still available? I would like to arrange a visit." />
          </label>
          <label className="inline-check">
            <input type="checkbox" name="contactShared" />
            Share my phone and email with the lister
          </label>
          <ErrorNote message={inquiry.error} />
          <button className="button" disabled={inquiry.busy}>Send inquiry</button>
        </form>
      )}
    </div>
  );
}
