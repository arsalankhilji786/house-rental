"use client";

import Link from "next/link";
import { api } from "@/lib/api-client";
import { formatDate, propertyHref } from "@/lib/format";
import type { InquiryView } from "@/server/services/inquiry.service";
import { ActionButton } from "../ActionButton";
import { ErrorNote } from "../ui";
import { useAction } from "../use-action";

export function InquiryThread({ inquiry: q, userId }: { inquiry: InquiryView; userId: string }) {
  const { run, busy, error } = useAction();
  const received = q.receiverId === userId;
  const messages = [
    { id: q.id, authorId: q.senderId, message: q.message, createdAt: q.createdAt },
    ...q.replies,
  ];

  return (
    <article className="card thread">
      <header className="row">
        <div>
          <h2>{q.otherName}</h2>
          <p className="muted">
            About <Link href={propertyHref(q.property)}>{q.property.title}</Link>
          </p>
          {q.tenantContact && (
            <p>Shared contact: {q.tenantContact.phone}, {q.tenantContact.email}</p>
          )}
        </div>
        <div className="row-end">
          <span className={`pill pill-${q.status === "unread" ? "wait" : "muted"}`}>
            {q.status === "unread" ? "Unread" : q.status === "read" ? "Read" : "Replied"}
          </span>
          {received && q.status === "unread" && (
            <ActionButton url={`/api/inquiries/${q.id}/read`} method="PATCH" variant="secondary">
              Mark as read
            </ActionButton>
          )}
        </div>
      </header>
      <ul className="messages">
        {messages.map((m) => (
          <li key={m.id} className={m.authorId === userId ? "mine" : undefined}>
            <p>{m.message}</p>
            <small>{m.authorId === userId ? "You" : q.otherName}, {formatDate(m.createdAt)}</small>
          </li>
        ))}
      </ul>
      <form className="review" onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const message = new FormData(form).get("message");
        if (await run(() => api(`/api/inquiries/${q.id}/replies`, "POST", { message }))) form.reset();
      }}>
        <input name="message" required maxLength={2000} placeholder="Write a reply" aria-label="Reply" />
        <button className="button button-small" disabled={busy}>Send reply</button>
      </form>
      <ErrorNote message={error} />
    </article>
  );
}
