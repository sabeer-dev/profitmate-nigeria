"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireBusiness, requireUser } from "@/lib/auth";

const businessSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a business name with at least 2 characters.")
    .max(120, "Business name is too long."),
  phone: z.string().trim().max(40, "Phone number is too long.").optional(),
  email: z
    .union([z.literal(""), z.string().trim().email("Enter a valid business email.")])
    .optional(),
  address: z.string().trim().max(300, "Address is too long.").optional(),
});

function emptyToNull(value) {
  const trimmed = String(value || "").trim();
  return trimmed.length ? trimmed : null;
}

export async function createBusiness(prevState, formData) {
  const { supabase, user } = await requireUser("/onboarding");
  const parsed = businessSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the business details.",
    };
  }

  const { name, phone, email, address } = parsed.data;
  const { error } = await supabase.from("businesses").insert({
    owner_id: user.id,
    name,
    phone: emptyToNull(phone),
    email: emptyToNull(email),
    address: emptyToNull(address),
  });

  if (error) {
    return { error: `Could not create the business: ${error.message}` };
  }

  revalidatePath("/app");
  revalidatePath("/onboarding");
  redirect("/app");
}

export async function updateBusiness(prevState, formData) {
  const { supabase, business, role } = await requireBusiness();

  if (role !== "owner" && role !== "manager") {
    return { error: "Only the owner or a manager can edit business details." };
  }

  const parsed = businessSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the business details.",
    };
  }

  const { name, phone, email, address } = parsed.data;
  const { error } = await supabase
    .from("businesses")
    .update({
      name,
      phone: emptyToNull(phone),
      email: emptyToNull(email),
      address: emptyToNull(address),
    })
    .eq("id", business.id);

  if (error) {
    return { error: `Could not save business details: ${error.message}` };
  }

  revalidatePath("/app");
  revalidatePath("/app/settings");
  return { success: true, message: "Business details saved." };
}
