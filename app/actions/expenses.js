"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";
import { friendlyDbError } from "@/lib/cloud";

const expenseSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]).optional(),
  category: z
    .string()
    .trim()
    .min(1, "Choose or enter a category.")
    .max(60, "Category is too long."),
  description: z
    .string()
    .trim()
    .min(1, "Describe the expense.")
    .max(200, "Description is too long."),
  amount: z.coerce
    .number()
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(1_000_000_000_000, "That amount is too large."),
  expense_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid expense date."),
});

function revalidateExpensePaths() {
  revalidatePath("/app");
  revalidatePath("/app/expenses");
  revalidatePath("/app/reports");
}

export async function saveExpense(prevState, formData) {
  const { supabase, business, user } = await requireBusiness();
  const parsed = expenseSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the expense details.",
    };
  }

  const { id, category, description, amount, expense_date } = parsed.data;
  const payload = {
    category,
    description,
    amount,
    expense_date,
  };

  if (id) {
    const { error } = await supabase
      .from("expenses")
      .update(payload)
      .eq("id", id)
      .eq("business_id", business.id)
      .select("id")
      .single();

    if (error) {
      return { error: friendlyDbError(error) };
    }
  } else {
    const { error } = await supabase.from("expenses").insert({
      ...payload,
      business_id: business.id,
      created_by: user.id,
    });

    if (error) {
      return { error: friendlyDbError(error) };
    }
  }

  revalidateExpensePaths();
  return {
    success: true,
    message: id ? "Expense updated." : "Expense recorded.",
  };
}

export async function deleteExpense(expenseId) {
  const { supabase, business } = await requireBusiness();
  const parsed = z.string().uuid().safeParse(expenseId);

  if (!parsed.success) {
    return { error: "Invalid expense." };
  }

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", parsed.data)
    .eq("business_id", business.id);

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidateExpensePaths();
  return { success: true, message: "Expense deleted." };
}
