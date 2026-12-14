"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { ArrowRightIcon } from "@/components/Icons";

function safeNext(value) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/app";
}

function messageFor(error) {
  const text = String(error?.message || "").toLowerCase();

  if (text.includes("invalid login credentials")) {
    return "Email or password is incorrect. Please try again.";
  }

  if (text.includes("email not confirmed")) {
    return "Please confirm your email before signing in. Check your inbox for the confirmation link.";
  }

  if (text.includes("already registered") || text.includes("already exists")) {
    return "An account with this email already exists. Try signing in instead.";
  }

  if (text.includes("password") && text.includes("6")) {
    return "Use a password with at least 6 characters.";
  }

  if (text.includes("rate limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  return error?.message || "Something went wrong. Please try again.";
}

export default function EmailAuthForm({ next = "/app" }) {
  const router = useRouter();
  const destination = safeNext(next);
  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.",
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
            data: { full_name: fullName.trim() },
          },
        });

        if (signUpError) {
          setError(messageFor(signUpError));
          return;
        }

        if (data.session) {
          router.push(destination);
          router.refresh();
          return;
        }

        setNotice(
          "Account created. Check your email for the confirmation link, then sign in.",
        );
        setMode("signin");
        setPassword("");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(messageFor(signInError));
        return;
      }

      router.push(destination);
      router.refresh();
    } catch (authError) {
      setError(messageFor(authError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="email-auth">
      <div className="auth-tabs" role="tablist" aria-label="Email account">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={`auth-tab ${mode === "signin" ? "is-active" : ""}`}
          onClick={() => switchMode("signin")}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`auth-tab ${mode === "signup" ? "is-active" : ""}`}
          onClick={() => switchMode("signup")}
        >
          Create account
        </button>
      </div>

      <form className="email-auth-form" onSubmit={handleSubmit}>
        {mode === "signup" ? (
          <div className="field">
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              className="input"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Your name"
              maxLength={120}
              autoComplete="name"
              required
            />
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            className="input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={6}
            required
          />
        </div>

        {notice ? (
          <p className="auth-notice" role="status">
            {notice}
          </p>
        ) : null}

        {error ? (
          <p className="auth-error" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn-primary auth-submit"
          disabled={loading}
        >
          {loading
            ? "Please wait…"
            : mode === "signup"
              ? "Create account"
              : "Sign in"}
          {!loading ? <ArrowRightIcon /> : null}
        </button>
      </form>
    </div>
  );
}
