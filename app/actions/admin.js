"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { friendlyDbError } from "@/lib/cloud";

const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["user", "admin"]),
});

export async function setUserRole(userId, role) {
  const { user } = await requireAdmin();
  const parsed = roleSchema.safeParse({ userId, role });

  if (!parsed.success) {
    return { error: "Invalid account or role." };
  }

  if (parsed.data.userId === user.id && parsed.data.role !== "admin") {
    return { error: "You cannot remove your own admin access." };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.userId);

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidatePath("/app/admin");
  return {
    success: true,
    message:
      parsed.data.role === "admin"
        ? "User promoted to administrator."
        : "Administrator access removed.",
  };
}
