"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canManage, requireBusiness } from "@/lib/auth";
import { friendlyDbError } from "@/lib/cloud";

const saleItemSchema = z.object({
  product_id: z.string().uuid("Choose a valid product."),
  quantity: z.coerce
    .number()
    .finite("Enter a valid quantity.")
    .positive("Quantity must be greater than zero.")
    .max(1_000_000_000),
  unit_price: z.coerce
    .number()
    .finite("Enter a valid price.")
    .min(0, "Price cannot be negative.")
    .max(1_000_000_000_000),
});

const saleSchema = z.object({
  customer_name: z.string().trim().max(120, "Customer name is too long.").optional(),
  sale_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid sale date."),
  payment_method: z.enum(["cash", "transfer", "pos", "credit", "other"]),
  additional_expenses: z.coerce
    .number()
    .finite()
    .min(0, "Additional expenses cannot be negative.")
    .max(1_000_000_000_000)
    .default(0),
  notes: z.string().trim().max(500, "Notes are too long.").optional(),
  items: z.array(saleItemSchema).min(1, "Add at least one product to the sale.").max(100),
});

function revalidateSalePaths() {
  revalidatePath("/app");
  revalidatePath("/app/sales");
  revalidatePath("/app/products");
  revalidatePath("/app/reports");
}

export async function createSale(input) {
  const { supabase, business, role } = await requireBusiness();

  if (!role) {
    return { error: "You do not have access to this business." };
  }

  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Check the sale details." };
  }

  const sale = parsed.data;
  const { data, error } = await supabase.rpc("create_sale", {
    p_business_id: business.id,
    p_customer_name: sale.customer_name || null,
    p_sale_date: sale.sale_date,
    p_payment_method: sale.payment_method,
    p_additional_expenses: sale.additional_expenses || 0,
    p_notes: sale.notes || null,
    p_items: sale.items,
  });

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidateSalePaths();
  return { success: true, saleId: data, message: "Sale recorded." };
}

export async function deleteSale(saleId) {
  const { supabase, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can delete a sale." };
  }

  const parsed = z.string().uuid().safeParse(saleId);
  if (!parsed.success) {
    return { error: "Invalid sale." };
  }

  const { error } = await supabase.rpc("delete_sale", {
    p_sale_id: parsed.data,
  });

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidateSalePaths();
  revalidatePath(`/app/sales/${parsed.data}`);
  return { success: true, message: "Sale deleted and stock restored." };
}
