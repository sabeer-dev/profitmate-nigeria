import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // The redirect below still clears the user's view of the app.
  }

  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
