"use client";

import { useState } from "react";
import {
  SUBSCRIPTION_PLANS,
  PAYMENT_METHODS,
  type SubscriptionPlanName,
} from "@/lib/constants";
import { formatPKR } from "@/lib/format";
import { api } from "@/lib/api-client";
import { useAction } from "@/components/use-action";

type PaymentMethodKey = keyof typeof PAYMENT_METHODS;

const PLAN_FEATURES: Record<SubscriptionPlanName, string[]> = {
  free: [
    "1 listing",
    "Basic listing visibility",
  ],
  silver: [
    "Up to 5 listings",
    "1 featured listing per month",
    "Priority support",
  ],
  gold: [
    "Unlimited listings",
    "3 featured listings per month",
    "Analytics access",
    "Priority support",
  ],
  agent_pro: [
    "Unlimited listings",
    "5 featured listings per month",
    "Analytics access",
    "Priority support",
    "Bulk upload",
    "Agent branding",
  ],
};

export function SubscriptionForm({ currentPlan }: {
  currentPlan: SubscriptionPlanName | null;
}) {
  const { run, busy, error, fields } = useAction();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanName | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("jazzcash");
  const [transactionRef, setTransactionRef] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const plan = selectedPlan ? SUBSCRIPTION_PLANS[selectedPlan] : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;
    const ok = await run(
      () => api("/api/subscriptions", "POST", {
        plan: selectedPlan,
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
        <h3>Subscription request submitted</h3>
        <p>Your payment is being reviewed. Your plan will upgrade once an admin confirms the payment.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {(Object.entries(SUBSCRIPTION_PLANS) as [SubscriptionPlanName, typeof SUBSCRIPTION_PLANS[SubscriptionPlanName]][]).map(
          ([key, planInfo]) => {
            const isCurrent = currentPlan === key;
            const isFree = planInfo.monthlyPricePkr === 0;
            return (
              <div
                key={key}
                className="card stack"
                style={{
                  outline: isCurrent ? "2px solid var(--good)" : selectedPlan === key ? "2px solid var(--accent)" : "none",
                  outlineOffset: "-2px",
                  position: "relative",
                }}
              >
                {isCurrent && (
                  <span
                    style={{
                      display: "inline-block",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "8px",
                      background: "var(--good-bg)",
                      color: "var(--good)",
                      fontSize: "var(--text-xs)",
                      fontWeight: 600,
                      alignSelf: "start",
                    }}
                  >
                    Current plan
                  </span>
                )}
                <h3>{planInfo.displayName}</h3>
                <p style={{ fontSize: "1.5rem", fontWeight: 700, margin: "0.25rem 0" }}>
                  {isFree ? "Free" : `${formatPKR(planInfo.monthlyPricePkr)}/mo`}
                </p>
                <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "var(--text-sm)", flex: "1 0 auto" }}>
                  {PLAN_FEATURES[key].map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                {!isCurrent && !isFree ? (
                  <button
                    type="button"
                    className={`button${selectedPlan === key ? "" : " button-secondary"} button-small`}
                    onClick={() => setSelectedPlan(key)}
                    style={{ marginTop: "0.75rem" }}
                  >
                    {selectedPlan === key ? "Selected" : "Upgrade"}
                  </button>
                ) : isCurrent ? (
                  <p className="muted" style={{ fontSize: "var(--text-sm)", marginTop: "0.75rem" }}>
                    You are on this plan
                  </p>
                ) : null}
              </div>
            );
          },
        )}
      </div>

      {selectedPlan && plan && plan.monthlyPricePkr > 0 && (
        <form onSubmit={handleSubmit} className="card stack">
          <h3>Upgrade to {plan.displayName} ({formatPKR(plan.monthlyPricePkr)}/month)</h3>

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
              <strong>Send {formatPKR(plan.monthlyPricePkr)} to:</strong>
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
            {busy ? "Submitting..." : "Subscribe"}
          </button>
        </form>
      )}
    </div>
  );
}
