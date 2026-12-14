import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Resolve the signed-in user and their profile. Profiles are created by the
 * database trigger, with a safe fallback for accounts created before it existed.
 */
export async function getAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) {
    return { supabase, user, profile: existing };
  }

  const fullName =
    user.user_metadata?.full_name || user.user_metadata?.name || "";
  const { data: created } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        full_name: fullName,
        phone: user.phone || null,
        role: "user",
      },
      { onConflict: "id" },
    )
    .select("*")
    .single();

  return { supabase, user, profile: created };
}

export async function requireUser(next = "/app") {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  return context;
}
