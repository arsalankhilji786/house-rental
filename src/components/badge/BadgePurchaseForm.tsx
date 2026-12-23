"use client";

import { useState } from "react";
import { VERIFICATION_BADGE_PRICE_PKR, PAYMENT_METHODS } from "@/lib/constants";
import { formatPKR } from "@/lib/format";
import { api } from "@/lib/api-client";
import { useAction } from "@/components/use-action";

type PaymentMethodKey = keyof typeof PAYMENT_METHODS;

export function BadgePurchaseForm({ hasBadge }: { hasBadge: boolean }) {
  const { run, busy, error, fields } = useAction();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("jazzcash");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (hasBadge) {
    return (
      <div className="card note note-good">
        <h3>You have the Verified Badge</h3>
        <p>Your premium verified badge is active and visible on your profile and listings.</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="card note note-good">
        <h3>Payment submitted</h3>
        <p>Your payment is being reviewed. Your badge will appear once an admin confirms the payment.</p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await run(
      () => api("/api/verification-badge", "POST", {
        paymentMethod,
        transactionRef: transactionRef.trim(),
      }),
      () => setSubmitted(true),
    );
  }

  return (
    <div className="stack">
      <div className="card stack" style={{ maxWidth: "480px" }}>
        <div style={{ textAlign: "center", padding: "1rem 0" }}>
          <span style={{ fontSize: "2.5rem" }}>&#10003;</span>
          <h3 style={{ margin: "0.5rem 0 0.25rem" }}>Premium Verified Badge</h3>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--accent)" }}>
            {formatPKR(VERIFICATION_BADGE_PRICE_PKR)}
          </p>
          <p className="muted" style={{ fontSize: "var(--text-sm)" }}>One-time payment</p>
        </div>
        <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "var(--text-sm)" }}>
          <li>Verified badge on your profile</li>
          <li>Badge shown on all your listings</li>
          <li>Increased trust with tenants</li>
          <li>Higher visibility in search results</li>
        </ul>
      </div>

      <form onSubmit={handleSubmit} className="card stack">
        <h3>Purchase Badge ({formatPKR(VERIFICATION_BADGE_PRICE_PKR)})</h3>

        <div className="field">
          <label className="field-label" htmlFor="paymentMethod">Payment method</label>
          <select id="paymentMethod" value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}>
            {(Object.entries(PAYMENT_METHODS) as [PaymentMethodKey, typeof PAYMENT_METHODS[PaymentMethodKey]][]).map(
              ([key, method]) => <option key={key} value={key}>{method.label}</option>,
            )}
          </select>
        </div>

        <div className="note">
          <p style={{ margin: 0 }}><strong>Send {formatPKR(VERIFICATION_BADGE_PRICE_PKR)} to:</strong></p>
          <p style={{ margin: "0.35rem 0 0" }}>
            {PAYMENT_METHODS[paymentMethod].label}:{" "}
            <strong>{PAYMENT_METHODS[paymentMethod].accountNumber}</strong>
            <br />Account title: <strong>{PAYMENT_METHODS[paymentMethod].accountTitle}</strong>
            {"bankName" in PAYMENT_METHODS[paymentMethod] && (
              <><br />Bank: <strong>{(PAYMENT_METHODS[paymentMethod] as typeof PAYMENT_METHODS["bank_transfer"]).bankName}</strong></>
            )}
          </p>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="transactionRef">Transaction reference number</label>
          <input id="transactionRef" type="text" value={transactionRef}
            onChange={(e) => setTransactionRef(e.target.value)}
            placeholder="Enter the transaction ID from your payment"
            required minLength={4} maxLength={200} />
          {fields.transactionRef && <span className="field-error">{fields.transactionRef}</span>}
          <span className="hint">The reference or transaction ID you received after sending the payment.</span>
        </div>

        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Submitting..." : "Purchase Badge"}
        </button>
      </form>
    </div>
  );
}
