"use client";

import { useState } from "react";
import AppLink from "@/components/AppLink";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { ArrowRightIcon, MailIcon } from "@/components/cloud/CloudIcons";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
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

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/app/settings")}`,
        },
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setNotice(
        "If that email has an account, a password reset link is on its way. Check your inbox and spam folder.",
      );
      setEmail("");
    } catch (resetError) {
      setError(resetError.message || "Could not send the reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout auth-layout-simple">
      <section className="auth-card">
        <div className="auth-card-head">
          <span className="eyebrow">
            <MailIcon />
            Account recovery
          </span>
          <h1>Reset your password</h1>
          <p>
            Enter the email address you used to create your Business Record
            account. We will send you a secure reset link.
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="reset-email">Email address</label>
            <input
              id="reset-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@business.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          {error ? (
            <p className="cloud-alert cloud-alert-error" role="alert">{error}</p>
          ) : null}
          {notice ? (
            <p className="cloud-alert cloud-alert-info" role="status">{notice}</p>
          ) : null}

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? "Sending…" : "Send reset link"}
            {!loading ? <ArrowRightIcon /> : null}
          </button>
        </form>

        <p className="auth-switch">
          Remembered it? <AppLink href="/login">Back to sign in</AppLink>
        </p>
      </section>
    </div>
  );
}
