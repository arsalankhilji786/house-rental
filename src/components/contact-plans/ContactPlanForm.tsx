"use client";

import { useState } from "react";
import { CONTACT_PLANS, PAYMENT_METHODS } from "@/lib/constants";
import { formatPKR } from "@/lib/format";
import { api } from "@/lib/api-client";
import { useAction } from "@/components/use-action";

type PlanKey = keyof typeof CONTACT_PLANS;
type PaymentMethodKey = keyof typeof PAYMENT_METHODS;

export function ContactPlanForm() {
  const { run, busy, error, fields } = useAction();
  const [selectedPlan, setSelectedPlan] = useState<PlanKey | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("jazzcash");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const plan = selectedPlan ? CONTACT_PLANS[selectedPlan] : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;
    await run(
      () => api("/api/contact-plans", "POST", {
        plan: selectedPlan,
        paymentMethod,
        transactionRef: transactionRef.trim(),
      }),
      () => setSubmitted(true),
    );
  }

  if (submitted) {
    return (
      <div className="card note note-good">
        <h3>Payment submitted</h3>
        <p>Your payment is being reviewed. Your contact plan will activate once an admin confirms the payment.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        <div
          className="card stack"
          style={{ outline: selectedPlan === "per_view" ? "2px solid var(--accent)" : "none", outlineOffset: "-2px" }}
        >
          <h3>Per View</h3>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.25rem 0" }}>
            {formatPKR(CONTACT_PLANS.per_view.pricePkr)}
          </p>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "var(--text-sm)", flex: "1 0 auto" }}>
            <li>1 contact view per purchase</li>
            <li>Instant access after approval</li>
          </ul>
          <button type="button" className={`button${selectedPlan === "per_view" ? "" : " button-secondary"} button-small`}
            onClick={() => setSelectedPlan("per_view")} style={{ marginTop: "0.75rem" }}>
            {selectedPlan === "per_view" ? "Selected" : "Buy"}
          </button>
        </div>

        <div
          className="card stack"
          style={{ outline: selectedPlan === "monthly_unlimited" ? "2px solid var(--accent)" : "none", outlineOffset: "-2px" }}
        >
          <span style={{ display: "inline-block", padding: "0.2rem 0.6rem", borderRadius: "8px", background: "var(--good-bg)", color: "var(--good)", fontSize: "var(--text-xs)", fontWeight: 600, alignSelf: "start" }}>
            Best value
          </span>
          <h3>Monthly Unlimited</h3>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.25rem 0" }}>
            {formatPKR(CONTACT_PLANS.monthly_unlimited.pricePkr)}/mo
          </p>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "var(--text-sm)", flex: "1 0 auto" }}>
            <li>Unlimited contact views</li>
            <li>30 days access</li>
            <li>No daily limits</li>
          </ul>
          <button type="button" className={`button${selectedPlan === "monthly_unlimited" ? "" : " button-secondary"} button-small`}
            onClick={() => setSelectedPlan("monthly_unlimited")} style={{ marginTop: "0.75rem" }}>
            {selectedPlan === "monthly_unlimited" ? "Selected" : "Subscribe"}
          </button>
        </div>
      </div>

      {selectedPlan && plan && (
        <form onSubmit={handleSubmit} className="card stack">
          <h3>Buy {CONTACT_PLANS[selectedPlan].label} ({formatPKR(plan.pricePkr)})</h3>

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
            <p style={{ margin: 0 }}><strong>Send {formatPKR(plan.pricePkr)} to:</strong></p>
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
            {busy ? "Submitting..." : "Submit Payment"}
          </button>
        </form>
      )}
    </div>
  );
}
