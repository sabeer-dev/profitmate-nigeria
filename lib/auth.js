import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Resolve the signed-in user and their profile. The profile is created by a
 * database trigger, with a safe upsert fallback for older accounts.
 */
export async function getAuthContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  let profile = null;
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  profile = existing;

  if (!profile) {
    const fullName =
      user.user_metadata?.full_name || user.user_metadata?.name || "";
    const { data: created } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: fullName,
          phone: user.phone || null,
        },
        { onConflict: "id" },
      )
      .select("*")
      .maybeSingle();
    profile = created;
  }

  return { supabase, user, profile };
}

export async function requireUser(nextPath = "/app") {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  return context;
}

export async function getCurrentBusiness(supabase, userId) {
  const { data, error } = await supabase
    .from("business_members")
    .select("role, business:businesses(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load business: ${error.message}`);
  }

  return {
    business: data?.business || null,
    role: data?.role || null,
  };
}

export async function requireBusiness() {
  const { supabase, user, profile } = await requireUser();
  const { business, role } = await getCurrentBusiness(supabase, user.id);

  if (!business) {
    redirect("/onboarding");
  }

  return { supabase, user, profile, business, role };
}

export async function requireAdmin() {
  const context = await requireUser();

  if (context.profile?.role !== "admin") {
    redirect("/app");
  }

  return context;
}

export function canManage(role) {
  return role === "owner" || role === "manager";
}
