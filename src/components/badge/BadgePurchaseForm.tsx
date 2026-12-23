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
          <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p>Badge visible on profile</p></div>
          <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p>Shown on all listings</p></div>
          <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p>Increased tenant trust</p></div>
          <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p>Higher search visibility</p></div>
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

  const method = PAYMENT_METHODS[paymentMethod];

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
        <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p><strong>Profile Badge</strong> — Verified checkmark on your profile</p></div>
        <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p><strong>Listing Badge</strong> — Shown on all your property listings</p></div>
        <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p><strong>Tenant Trust</strong> — Tenants prefer verified listers</p></div>
        <div className="badge-feature"><span className="badge-feature-icon">&#10003;</span><p><strong>Search Boost</strong> — Higher visibility in search results</p></div>
      </div>

      <form onSubmit={handleSubmit} className="badge-purchase-form">

        {/* Step 1 */}
        <div className="badge-step">
          <div className="badge-step-header">
            <span className="badge-step-num">1</span>
            <span className="badge-step-title">Choose payment method</span>
          </div>
          <div className="badge-step-body">
            <div className="badge-method-options">
              {(Object.entries(PAYMENT_METHODS) as [PaymentMethodKey, typeof PAYMENT_METHODS[PaymentMethodKey]][]).map(([key, m]) => (
                <label key={key} className={`badge-method-option${paymentMethod === key ? " badge-method-selected" : ""}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={key}
                    checked={paymentMethod === key}
                    onChange={() => setPaymentMethod(key)}
                  />
                  <span className="badge-method-label">{m.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Step 2 */}
        <div className="badge-step">
          <div className="badge-step-header">
            <span className="badge-step-num">2</span>
            <span className="badge-step-title">Send payment</span>
          </div>
          <div className="badge-step-body">
            <div className="badge-payment-details">
              <p className="badge-payment-instruction">
                Send <strong>{formatPKR(VERIFICATION_BADGE_PRICE_PKR)}</strong> to this account:
              </p>
              <div className="badge-payment-account">
                <div className="badge-payment-row">
                  <span className="badge-payment-key">Method</span>
                  <span className="badge-payment-val">{method.label}</span>
                </div>
                <div className="badge-payment-row">
                  <span className="badge-payment-key">Account</span>
                  <span className="badge-payment-val badge-payment-number">{method.accountNumber}</span>
                </div>
                <div className="badge-payment-row">
                  <span className="badge-payment-key">Title</span>
                  <span className="badge-payment-val">{method.accountTitle}</span>
                </div>
                {"bankName" in method && (
                  <div className="badge-payment-row">
                    <span className="badge-payment-key">Bank</span>
                    <span className="badge-payment-val">{(method as typeof PAYMENT_METHODS["bank_transfer"]).bankName}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className="badge-step">
          <div className="badge-step-header">
            <span className="badge-step-num">3</span>
            <span className="badge-step-title">Enter transaction ID</span>
          </div>
          <div className="badge-step-body">
            <div className="field">
              <label className="field-label" htmlFor="transactionRef">Transaction reference number</label>
              <input
                id="transactionRef"
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="e.g. TXN1234567890"
                required
                minLength={4}
                maxLength={200}
              />
              {fields.transactionRef && <span className="field-error">{fields.transactionRef}</span>}
              <span className="hint">The reference or transaction ID you received after sending the payment.</span>
            </div>
          </div>
        </div>

        {error && <p className="field-error" role="alert">{error}</p>}
        <button type="submit" className="button" disabled={busy || !transactionRef.trim()}>
          {busy ? "Submitting…" : "Submit & Get Verified Badge"}
        </button>
      </form>
    </div>
  );
}
