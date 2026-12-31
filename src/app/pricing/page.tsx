import Link from "next/link";
import type { Metadata } from "next";
import {
  SUBSCRIPTION_PLANS,
  PROMOTION_PACKAGES,
  CONTACT_PLANS,
  VERIFICATION_BADGE_PRICE_PKR,
  FREE_DAILY_CONTACTS,
} from "@/lib/constants";
import { formatPKR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Pricing — Basjao",
  description:
    "Affordable plans for property listers and tenants. Subscription plans, promoted listings, contact plans, and verified badges.",
  keywords: [
    "Basjao pricing",
    "rental listing plans Pakistan",
    "promote property Pakistan",
    "contact plans tenants",
  ],
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <section className="page page-wide">
      <header className="explore-heading">
        <span className="eyebrow">Pricing</span>
        <h1>Simple, Affordable Plans</h1>
        <p>Everything you need to list, promote, and rent properties in Pakistan.</p>
      </header>

      <h2>Subscription Plans</h2>
      <p className="muted">For property owners and agents who list rentals.</p>
      <div className="pricing-grid">
        {(Object.entries(SUBSCRIPTION_PLANS) as [string, typeof SUBSCRIPTION_PLANS[keyof typeof SUBSCRIPTION_PLANS]][]).map(
          ([key, plan]) => (
            <div key={key} className="card pricing-card">
              <h3>{plan.displayName}</h3>
              <p className="pricing-price">
                {plan.monthlyPricePkr === 0 ? "Free" : `${formatPKR(plan.monthlyPricePkr)}/mo`}
              </p>
              <ul className="pricing-features">
                <li>{plan.maxListings === Infinity ? "Unlimited" : plan.maxListings} listing{plan.maxListings !== 1 ? "s" : ""}</li>
                {plan.featuredListingsPerMonth > 0 && (
                  <li>{plan.featuredListingsPerMonth} featured listing{plan.featuredListingsPerMonth !== 1 ? "s" : ""}/month</li>
                )}
                {plan.analyticsAccess && <li>Analytics access</li>}
                {plan.prioritySupport && <li>Priority support</li>}
                {plan.bulkUpload && <li>Bulk upload</li>}
                {plan.agentBranding && <li>Agent branding</li>}
              </ul>
              <Link href="/dashboard/subscription" className="button button-small button-secondary">
                {plan.monthlyPricePkr === 0 ? "Get started" : "Upgrade"}
              </Link>
            </div>
          ),
        )}
      </div>

      <h2>Promote Your Listing</h2>
      <p className="muted">Boost visibility and get more inquiries on your properties.</p>
      <div className="pricing-grid pricing-grid-3">
        {(Object.entries(PROMOTION_PACKAGES) as [string, typeof PROMOTION_PACKAGES[keyof typeof PROMOTION_PACKAGES]][]).map(
          ([key, pkg]) => (
            <div key={key} className="card pricing-card">
              <h3>{pkg.label}</h3>
              <p className="pricing-price">{formatPKR(pkg.pricePkr)}</p>
              <ul className="pricing-features">
                <li>{pkg.days} days of promotion</li>
                <li>Featured in search results</li>
                <li>Highlighted listing card</li>
              </ul>
            </div>
          ),
        )}
      </div>

      <h2>Contact Plans</h2>
      <p className="muted">For tenants who want to contact more listers. {FREE_DAILY_CONTACTS} free contacts per day included.</p>
      <div className="pricing-grid pricing-grid-3">
        <div className="card pricing-card">
          <h3>Free</h3>
          <p className="pricing-price">PKR 0</p>
          <ul className="pricing-features">
            <li>{FREE_DAILY_CONTACTS} contact views per day</li>
            <li>No payment required</li>
          </ul>
        </div>
        {(Object.entries(CONTACT_PLANS) as [string, typeof CONTACT_PLANS[keyof typeof CONTACT_PLANS]][]).map(
          ([key, plan]) => (
            <div key={key} className="card pricing-card">
              <h3>{plan.label}</h3>
              <p className="pricing-price">{formatPKR(plan.pricePkr)}{plan.views === null ? "/mo" : ""}</p>
              <ul className="pricing-features">
                <li>{plan.views === null ? "Unlimited contact views" : `${plan.views} contact view`}</li>
                {plan.views === null && <li>30 days access</li>}
              </ul>
              <Link href="/dashboard/contact-plans" className="button button-small button-secondary">Buy</Link>
            </div>
          ),
        )}
      </div>

      <h2>Verified Badge</h2>
      <p className="muted">Build trust with a premium verified badge on your profile.</p>
      <div className="pricing-grid pricing-grid-3">
        <div className="card pricing-card">
          <h3>Premium Badge</h3>
          <p className="pricing-price">{formatPKR(VERIFICATION_BADGE_PRICE_PKR)}</p>
          <ul className="pricing-features">
            <li>One-time payment</li>
            <li>Badge on profile &amp; listings</li>
            <li>Increased trust</li>
            <li>Higher search visibility</li>
          </ul>
          <Link href="/dashboard/badge" className="button button-small button-secondary">Get Badge</Link>
        </div>
      </div>

      <div className="card" style={{ textAlign: "center", marginTop: "2rem", padding: "2rem" }}>
        <h3>Payment Methods</h3>
        <p className="muted">We accept JazzCash, Easypaisa, and Meezan Bank transfers.</p>
        <p>
          <Link href="/register" className="button">Create Account</Link>
        </p>
      </div>
    </section>
  );
}
