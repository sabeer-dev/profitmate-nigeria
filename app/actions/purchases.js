"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canManage, requireBusiness } from "@/lib/auth";
import { friendlyDbError } from "@/lib/cloud";

const purchaseItemSchema = z.object({
  product_id: z.string().uuid("Choose a valid product."),
  quantity: z.coerce
    .number()
    .finite("Enter a valid quantity.")
    .positive("Quantity must be greater than zero.")
    .max(1_000_000_000),
  unit_cost: z.coerce
    .number()
    .finite("Enter a valid cost.")
    .min(0, "Cost cannot be negative.")
    .max(1_000_000_000_000),
});

const purchaseSchema = z.object({
  supplier_name: z.string().trim().max(120, "Supplier name is too long.").optional(),
  reference: z.string().trim().max(80, "Reference is too long.").optional(),
  purchase_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid purchase date."),
  notes: z.string().trim().max(500, "Notes are too long.").optional(),
  items: z
    .array(purchaseItemSchema)
    .min(1, "Add at least one product to the purchase.")
    .max(100),
});

function revalidatePurchasePaths() {
  revalidatePath("/app");
  revalidatePath("/app/purchases");
  revalidatePath("/app/products");
  revalidatePath("/app/reports");
}

export async function createPurchase(input) {
  const { supabase, business, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can record purchases." };
  }

  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the purchase details.",
    };
  }

  const purchase = parsed.data;
  const { data, error } = await supabase.rpc("create_purchase", {
    p_business_id: business.id,
    p_supplier_name: purchase.supplier_name || null,
    p_reference: purchase.reference || null,
    p_purchase_date: purchase.purchase_date,
    p_notes: purchase.notes || null,
    p_items: purchase.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_cost: item.unit_cost,
    })),
  });

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidatePurchasePaths();
  return { success: true, purchaseId: data, message: "Purchase recorded." };
}

export async function deletePurchase(purchaseId) {
  const { supabase, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can delete a purchase." };
  }

  const parsed = z.string().uuid().safeParse(purchaseId);
  if (!parsed.success) {
    return { error: "Invalid purchase." };
  }

  const { error } = await supabase.rpc("delete_purchase", {
    p_purchase_id: parsed.data,
  });

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidatePurchasePaths();
  return { success: true, message: "Purchase deleted and stock reversed." };
}
