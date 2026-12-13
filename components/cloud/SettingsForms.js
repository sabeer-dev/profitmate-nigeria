"use client";

import { useActionState, useState } from "react";
import { updateBusiness } from "@/app/actions/business";
import { updateAccount } from "@/app/actions/account";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import SubmitButton from "@/components/cloud/SubmitButton";
import { CheckIcon, SaveIcon, ShieldIcon } from "@/components/Icons";

const initialState = { error: "", success: false, message: "" };

export function BusinessSettingsForm({ business, canEdit }) {
  const [state, formAction] = useActionState(updateBusiness, initialState);

  return (
    <form className="cloud-form" action={formAction}>
      <div className="field">
        <label htmlFor="settings-business-name">Business name <span className="required-mark">*</span></label>
        <input
          id="settings-business-name"
          name="name"
          className="input"
          type="text"
          maxLength={120}
          defaultValue={business.name}
          disabled={!canEdit}
          required
        />
      </div>

      <div className="field-grid">
        <div className="field">
          <label htmlFor="settings-business-phone">Phone</label>
          <input
            id="settings-business-phone"
            name="phone"
            className="input"
            type="tel"
            maxLength={40}
            defaultValue={business.phone || ""}
            disabled={!canEdit}
            placeholder="e.g. 0803 123 4567"
          />
        </div>
        <div className="field">
          <label htmlFor="settings-business-email">Business email</label>
          <input
            id="settings-business-email"
            name="email"
            className="input"
            type="email"
            maxLength={160}
            defaultValue={business.email || ""}
            disabled={!canEdit}
            placeholder="e.g. hello@business.com"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="settings-business-address">Address</label>
        <input
          id="settings-business-address"
          name="address"
          className="input"
          type="text"
          maxLength={300}
          defaultValue={business.address || ""}
          disabled={!canEdit}
          placeholder="e.g. 12 Market Road, Kano"
        />
      </div>

      {state?.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="cloud-alert cloud-alert-success" role="status">
          <CheckIcon /> {state.message}
        </p>
      ) : null}

      {canEdit ? (
        <SubmitButton pendingText="Saving…" className="btn btn-primary">
          <SaveIcon /> Save business details
        </SubmitButton>
      ) : (
        <p className="cloud-note">
          Only the owner or a manager can edit business details.
        </p>
      )}
    </form>
  );
}

export function AccountSettingsForm({ profile, email }) {
  const [state, formAction] = useActionState(updateAccount, initialState);

  return (
    <form className="cloud-form" action={formAction}>
      <div className="field">
        <label htmlFor="settings-account-name">Your name</label>
        <input
          id="settings-account-name"
          name="full_name"
          className="input"
          type="text"
          maxLength={120}
          defaultValue={profile?.full_name || ""}
          placeholder="Your full name"
        />
      </div>

      <div className="field">
        <label htmlFor="settings-account-phone">Phone</label>
        <input
          id="settings-account-phone"
          name="phone"
          className="input"
          type="tel"
          maxLength={40}
          defaultValue={profile?.phone || ""}
          placeholder="e.g. 0803 123 4567"
        />
      </div>

      <div className="field">
        <label htmlFor="settings-account-email">Sign-in email</label>
        <input
          id="settings-account-email"
          className="input"
          type="email"
          value={email || ""}
          readOnly
          disabled
        />
        <small className="field-help">
          Your sign-in email is managed by Supabase Authentication.
        </small>
      </div>

      {state?.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{state.error}</p>
      ) : null}
      {state?.success ? (
        <p className="cloud-alert cloud-alert-success" role="status">
          <CheckIcon /> {state.message}
        </p>
      ) : null}

      <SubmitButton pendingText="Saving…" className="btn btn-primary">
        <SaveIcon /> Save account details
      </SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!isSupabaseConfigured()) {
      setError("Cloud sign-in is not configured on this deployment.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setNotice("Password updated. Use it next time you sign in.");
      setPassword("");
      setConfirm("");
    } catch (updateError) {
      setError(updateError.message || "Could not update the password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="cloud-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="settings-new-password">New password</label>
        <input
          id="settings-new-password"
          className="input"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 8 characters"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="settings-confirm-password">Confirm password</label>
        <input
          id="settings-confirm-password"
          className="input"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Repeat the password"
          required
        />
      </div>

      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">{error}</p>
      ) : null}
      {notice ? (
        <p className="cloud-alert cloud-alert-success" role="status">
          <ShieldIcon /> {notice}
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "Updating…" : "Set new password"}
      </button>
    </form>
  );
}
