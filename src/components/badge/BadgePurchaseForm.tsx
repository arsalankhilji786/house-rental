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
      <div className="badge-hero">
        <div className="badge-hero-icon">&#10003;</div>
        <h2>Verified Badge Active</h2>
        <p className="badge-hero-sub">Your premium badge is visible on your profile and all listings.</p>
        <div className="badge-features">
          <div className="badge-feature">
            <span className="badge-feature-icon">&#10003;</span>
            <p>Badge visible on profile</p>
          </div>
          <div className="badge-feature">
            <span className="badge-feature-icon">&#10003;</span>
            <p>Shown on all listings</p>
          </div>
          <div className="badge-feature">
            <span className="badge-feature-icon">&#10003;</span>
            <p>Increased tenant trust</p>
          </div>
          <div className="badge-feature">
            <span className="badge-feature-icon">&#10003;</span>
            <p>Higher search visibility</p>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="badge-hero">
        <div className="badge-hero-icon">&#9203;</div>
        <h2>Payment Under Review</h2>
        <p className="badge-hero-sub">Your badge will appear once an admin confirms the payment. This usually takes a few hours.</p>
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
      <div className="badge-hero">
        <div className="badge-hero-icon">&#10003;</div>
        <h2>Premium Verified Badge</h2>
        <p className="badge-hero-price">{formatPKR(VERIFICATION_BADGE_PRICE_PKR)}</p>
        <p className="badge-hero-sub">One-time payment — lifetime badge</p>
      </div>

      <div className="badge-features">
        <div className="badge-feature">
          <span className="badge-feature-icon">&#10003;</span>
          <p><strong>Profile Badge</strong> — Verified checkmark on your profile</p>
        </div>
        <div className="badge-feature">
          <span className="badge-feature-icon">&#10003;</span>
          <p><strong>Listing Badge</strong> — Shown on all your property listings</p>
        </div>
        <div className="badge-feature">
          <span className="badge-feature-icon">&#10003;</span>
          <p><strong>Tenant Trust</strong> — Tenants prefer verified listers</p>
        </div>
        <div className="badge-feature">
          <span className="badge-feature-icon">&#10003;</span>
          <p><strong>Search Boost</strong> — Higher visibility in search results</p>
        </div>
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
          {busy ? "Submitting..." : "Get Verified Badge"}
        </button>
      </form>
    </div>
  );
}
