"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppLink from "@/components/AppLink";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  ArrowRightIcon,
  CheckIcon,
  LockIcon,
  MailIcon,
  ShieldIcon,
  SparklesIcon,
} from "@/components/cloud/CloudIcons";

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

export default function AuthForm({ mode = "login", next = "/app" }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const isSignup = mode === "signup";
  const destination = safeNext(next);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!isSupabaseConfigured()) {
      setError("Cloud sign-in is not configured on this deployment.");
      return;
    }

    if (isSignup && fullName.trim().length < 2) {
      setError("Enter your name or business owner name.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.replace(destination);
          router.refresh();
          return;
        }

        setNotice(
          "Account created. Check your email for the confirmation link, then sign in.",
        );
        setPassword("");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(
          signInError.message === "Invalid login credentials"
            ? "Email or password is not correct."
            : signInError.message,
        );
        return;
      }

      router.replace(destination);
      router.refresh();
    } catch (submitError) {
      setError(submitError.message || "Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setNotice("");

    if (!isSupabaseConfigured()) {
      setError("Cloud sign-in is not configured on this deployment.");
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
        },
      });

      if (oauthError) {
        setError(
          oauthError.message.includes("provider is not enabled")
            ? "Google sign-in is not enabled yet. Use email and password, or enable Google in Supabase Authentication → Providers."
            : oauthError.message,
        );
      }
    } catch (oauthError) {
      setError(oauthError.message || "Could not start Google sign-in.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-card-head">
          <span className="eyebrow">
            <ShieldIcon />
            Secure cloud account
          </span>
          <h1 id="auth-title">
            {isSignup ? "Create your business account" : "Welcome back"}
          </h1>
          <p>
            {isSignup
              ? "Your products, sales, purchases and reports are protected by your own login."
              : "Sign in to manage your inventory, sales, purchases and profit reports."}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-ghost auth-google"
          onClick={handleGoogle}
          disabled={loading || googleLoading}
        >
          <span className="auth-google-mark" aria-hidden="true">G</span>
          {googleLoading ? "Opening Google…" : "Continue with Google"}
        </button>

        <div className="auth-divider">
          <span>or use email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup ? (
            <div className="field">
              <label htmlFor="auth-name">Your name</label>
              <input
                id="auth-name"
                className="input"
                type="text"
                autoComplete="name"
                maxLength={120}
                placeholder="e.g. Sabeer Ahmed"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@business.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={8}
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error ? (
            <p className="cloud-alert cloud-alert-error" role="alert">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p className="cloud-alert cloud-alert-info" role="status">
              {notice}
            </p>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary auth-submit"
            disabled={loading || googleLoading}
          >
            {loading ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
            {!loading ? <ArrowRightIcon /> : null}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New to Business Record Cloud?"}{" "}
          <AppLink href={isSignup ? `/login?next=${encodeURIComponent(destination)}` : `/signup?next=${encodeURIComponent(destination)}`}>
            {isSignup ? "Sign in" : "Create an account"}
          </AppLink>
        </p>

        {!isSignup ? (
          <p className="auth-switch auth-forgot">
            <AppLink href="/forgot-password">Forgot your password?</AppLink>
          </p>
        ) : null}
      </section>

      <aside className="auth-aside">
        <span className="auth-aside-icon">
          <SparklesIcon />
        </span>
        <h2>One clear record of your business</h2>
        <p>
          Business Record Cloud keeps your stock, purchases, sales and expenses
          together, then calculates profit automatically in Naira.
        </p>
        <ul className="auth-benefits">
          <li><CheckIcon /> Inventory and low-stock alerts</li>
          <li><CheckIcon /> Sales and purchase records with line items</li>
          <li><CheckIcon /> Automatic profit and margin reports</li>
          <li><LockIcon /> Private data protected by row-level security</li>
        </ul>
        <div className="auth-aside-foot">
          <span>Prefer the offline calculator?</span>
          <AppLink href="/calculator">Open it without signing in <ArrowRightIcon /></AppLink>
        </div>
      </aside>
    </div>
  );
}
