"use client";

import { useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.4-.19-2.06H12v3.9h5.38a4.6 4.6 0 0 1-2 3.02v2.53h3.24c1.9-1.75 2.98-4.33 2.98-7.39Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.62-2.38l-3.24-2.53c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.61A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.41 13.93A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.93V7.46H3.07A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.54l3.34-2.61Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.95c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.93 5.46l3.34 2.61C7.2 7.71 9.4 5.95 12 5.95Z"
      />
    </svg>
  );
}

function messageFor(error) {
  const text = String(error?.message || "").toLowerCase();

  if (text.includes("provider is not enabled") || text.includes("not enabled")) {
    return "Google sign-in is not enabled yet. Add your Google Client ID and Client Secret in Supabase → Authentication → Providers → Google.";
  }

  if (text.includes("redirect") || text.includes("url")) {
    return "Google sign-in is almost ready. Add this site and the Supabase callback URL to your Google OAuth and Supabase redirect settings.";
  }

  return error?.message || "Could not start Google sign-in. Please try again.";
}

export default function GoogleSignIn({ next = "/app" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signInWithGoogle() {
    setError("");

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment.",
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (signInError) {
        setError(messageFor(signInError));
        setLoading(false);
      }
    } catch (signInError) {
      setError(messageFor(signInError));
      setLoading(false);
    }
  }

  return (
    <div className="google-signin">
      <button
        type="button"
        className="google-btn"
        onClick={signInWithGoogle}
        disabled={loading}
      >
        <GoogleIcon />
        <span>{loading ? "Opening Google…" : "Continue with Google"}</span>
      </button>
      {error ? (
        <p className="google-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
