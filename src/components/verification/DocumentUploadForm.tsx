"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";
import { DOCUMENT_LABELS, MAX_UPLOAD_BYTES, type DocumentType } from "@/lib/constants";
import { ErrorNote, Field } from "../ui";
import { useAction } from "../use-action";

export function DocumentUploadForm({ types, propertyId }: { types: DocumentType[]; propertyId?: string }) {
  const { run, busy, error } = useAction();
  const [message, setMessage] = useState("");
  const [tooBig, setTooBig] = useState(false);

  return (
    <form
      className="edit-section stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setMessage("");
        const ok = await run(() => api("/api/verification/documents", "POST", new FormData(form)));
        if (ok) {
          form.reset();
          setMessage(propertyId
            ? "Uploaded. It is now waiting for location review."
            : "Uploaded. It is now waiting for review.");
        }
      }}
    >
      <h2>{propertyId ? "Upload location proof" : "Upload a document"}</h2>
      {propertyId && <input type="hidden" name="propertyId" value={propertyId} />}
      <Field label="Document type">
        <select name="documentType" required defaultValue="">
          <option value="" disabled>Choose one</option>
          {types.map((t) => <option key={t} value={t}>{DOCUMENT_LABELS[t]}</option>)}
        </select>
      </Field>
      <Field
        label="Document number (optional)"
        hint={propertyId ? "Optional reference number. Stored encrypted." : "For example your CNIC number. Stored encrypted."}
      >
        <input name="documentNumber" maxLength={60} autoComplete="off" />
      </Field>
      <Field label="File" hint="PDF, JPG, PNG or WebP, up to 5 MB."
        error={tooBig ? "That file is larger than 5 MB." : undefined}>
        <input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.webp"
          onChange={(e) => setTooBig((e.target.files?.[0]?.size ?? 0) > MAX_UPLOAD_BYTES)} />
      </Field>
      <p className="note">
        {propertyId
          ? "Only you and our review team can open this proof. A location badge is shown publicly only after admin approval."
          : "Only you and our review team can open this file."}
      </p>
      <ErrorNote message={error} />
      {message && <p className="note note-good" role="status">{message}</p>}
      <button className="button" disabled={busy || tooBig}>{busy ? "Uploading…" : "Upload for review"}</button>
    </form>
  );
}
