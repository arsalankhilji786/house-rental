"use client";

import { useState } from "react";
import {
  PROMOTION_PACKAGES,
  PAYMENT_METHODS,
  type PromotionPackageName,
} from "@/lib/constants";
import { formatPKR } from "@/lib/format";
import { api } from "@/lib/api-client";
import { useAction } from "@/components/use-action";

type PaymentMethodKey = keyof typeof PAYMENT_METHODS;

export function PromoteForm({ propertyId, propertyTitle }: {
  propertyId: string;
  propertyTitle: string;
}) {
  const { run, busy, error, fields } = useAction();
  const [selectedPackage, setSelectedPackage] = useState<PromotionPackageName | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("jazzcash");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const pkg = selectedPackage ? PROMOTION_PACKAGES[selectedPackage] : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPackage) return;
    const ok = await run(
      () => api(`/api/properties/${propertyId}/promote`, "POST", {
        packageType: selectedPackage,
        paymentMethod,
        transactionRef: transactionRef.trim(),
      }),
      () => setSubmitted(true),
    );
    if (!ok) return;
  }

  if (submitted) {
    return (
      <div className="card note note-good">
        <h3>Promotion request submitted</h3>
        <p>Your payment is being reviewed. The promotion will activate once an admin confirms the payment.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <h2>Choose a promotion package</h2>
      <p className="muted">Promote "{propertyTitle}" to get more visibility.</p>

      <div className="grid-3">
        {(Object.entries(PROMOTION_PACKAGES) as [PromotionPackageName, typeof PROMOTION_PACKAGES[PromotionPackageName]][]).map(
          ([key, pkg]) => (
            <button
              key={key}
              type="button"
              className={`card${selectedPackage === key ? " card-selected" : ""}`}
              onClick={() => setSelectedPackage(key)}
              style={{
                cursor: "pointer",
                outline: selectedPackage === key ? "2px solid var(--accent)" : "none",
                outlineOffset: "-2px",
                textAlign: "left",
              }}
            >
              <h3>{pkg.label}</h3>
              <p style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.5rem 0" }}>
                {formatPKR(pkg.pricePkr)}
              </p>
              <p className="muted">{pkg.days} days of promotion</p>
              <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.2rem", fontSize: "var(--text-sm)" }}>
                <li>Highlighted in search results</li>
                <li>Featured on homepage</li>
                {pkg.days >= 15 && <li>Priority placement</li>}
                {pkg.days >= 30 && <li>Social media boost</li>}
              </ul>
            </button>
          ),
        )}
      </div>

      {selectedPackage && pkg && (
        <form onSubmit={handleSubmit} className="card stack">
          <h3>Payment details for {pkg.label} ({formatPKR(pkg.pricePkr)})</h3>

          <div className="field">
            <label className="field-label" htmlFor="paymentMethod">Payment method</label>
            <select
              id="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
            >
              {(Object.entries(PAYMENT_METHODS) as [PaymentMethodKey, typeof PAYMENT_METHODS[PaymentMethodKey]][]).map(
                ([key, method]) => (
                  <option key={key} value={key}>{method.label}</option>
                ),
              )}
            </select>
          </div>

          <div className="note">
            <p style={{ margin: 0 }}>
              <strong>Send {formatPKR(pkg.pricePkr)} to:</strong>
            </p>
            <p style={{ margin: "0.35rem 0 0" }}>
              {PAYMENT_METHODS[paymentMethod].label}:
              {" "}<strong>{PAYMENT_METHODS[paymentMethod].accountNumber}</strong>
              <br />
              Account title: <strong>{PAYMENT_METHODS[paymentMethod].accountTitle}</strong>
              {"bankName" in PAYMENT_METHODS[paymentMethod] && (
                <><br />Bank: <strong>{(PAYMENT_METHODS[paymentMethod] as typeof PAYMENT_METHODS["bank_transfer"]).bankName}</strong></>
              )}
            </p>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="transactionRef">Transaction reference number</label>
            <input
              id="transactionRef"
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="Enter the transaction ID from your payment"
              required
              minLength={4}
              maxLength={200}
            />
            {fields.transactionRef && (
              <span className="field-error">{fields.transactionRef}</span>
            )}
            <span className="hint">
              The reference or transaction ID you received after sending the payment.
            </span>
          </div>

          {error && <p className="field-error" role="alert">{error}</p>}

          <button type="submit" className="button" disabled={busy}>
            {busy ? "Submitting..." : "Submit promotion request"}
          </button>
        </form>
      )}
    </div>
  );
}
