"use client";

import { useActionState } from "react";
import { createBusiness } from "@/app/actions/business";
import SubmitButton from "@/components/cloud/SubmitButton";
import { ArrowRightIcon, BoxIcon, ShieldIcon } from "@/components/cloud/CloudIcons";

const initialState = { error: "" };

export default function BusinessForm({ userName = "" }) {
  const [state, formAction] = useActionState(createBusiness, initialState);

  return (
    <div className="onboarding-layout">
      <section className="auth-card onboarding-card">
        <div className="auth-card-head">
          <span className="eyebrow">
            <BoxIcon />
            Set up your workspace
          </span>
          <h1>Tell us about your business</h1>
          <p>
            {userName ? `Welcome, ${userName}. ` : ""}
            This creates your private business workspace. You can change these
            details later in Settings.
          </p>
        </div>

        <form className="auth-form" action={formAction}>
          <div className="field">
            <label htmlFor="business-name">Business name <span className="required-mark">*</span></label>
            <input
              id="business-name"
              name="name"
              className="input"
              type="text"
              autoComplete="organization"
              maxLength={120}
              placeholder="e.g. Ada's Market"
              required
            />
          </div>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="business-phone">Phone (optional)</label>
              <input
                id="business-phone"
                name="phone"
                className="input"
                type="tel"
                autoComplete="tel"
                maxLength={40}
                placeholder="e.g. 0803 123 4567"
              />
            </div>
            <div className="field">
              <label htmlFor="business-email">Business email (optional)</label>
              <input
                id="business-email"
                name="email"
                className="input"
                type="email"
                autoComplete="email"
                maxLength={160}
                placeholder="e.g. hello@business.com"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="business-address">Address (optional)</label>
            <input
              id="business-address"
              name="address"
              className="input"
              type="text"
              autoComplete="street-address"
              maxLength={300}
              placeholder="e.g. 12 Market Road, Kano"
            />
          </div>

          {state?.error ? (
            <p className="cloud-alert cloud-alert-error" role="alert">{state.error}</p>
          ) : null}

          <SubmitButton pendingText="Creating workspace…" className="btn btn-primary auth-submit">
            Create business workspace <ArrowRightIcon />
          </SubmitButton>
        </form>
      </section>

      <aside className="auth-aside onboarding-aside">
        <span className="auth-aside-icon"><ShieldIcon /></span>
        <h2>Private by default</h2>
        <p>
          Your records are isolated with database row-level security. Only you
          and the people you invite can see your business data.
        </p>
        <ul className="auth-benefits">
          <li>Products, stock and low-stock alerts</li>
          <li>Sales, purchases and expense records</li>
          <li>Automatic profit calculations in Naira</li>
          <li>Reports you can print or export</li>
        </ul>
      </aside>
    </div>
  );
}
