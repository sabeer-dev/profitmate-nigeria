"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyDbError } from "@/lib/cloud";

const accountSchema = z.object({
  full_name: z
    .string()
    .trim()
    .max(120, "Name is too long.")
    .optional()
    .default(""),
  phone: z
    .string()
    .trim()
    .max(40, "Phone number is too long.")
    .optional()
    .default(""),
});

export async function updateAccount(prevState, formData) {
  const { supabase, user } = await requireUser("/app/settings");
  const parsed = accountSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check your account details.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name || "",
      phone: parsed.data.phone || null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidatePath("/app");
  revalidatePath("/app/settings");
  return { success: true, message: "Account details saved." };
}
