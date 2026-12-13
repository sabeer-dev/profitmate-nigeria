"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canManage, requireBusiness } from "@/lib/auth";
import { friendlyDbError } from "@/lib/cloud";

const amount = z.coerce
  .number()
  .finite("Enter a valid number.")
  .min(0, "Amount cannot be negative.")
  .max(1_000_000_000_000, "That amount is too large.");

const quantity = z.coerce
  .number()
  .finite("Enter a valid quantity.")
  .min(0, "Quantity cannot be negative.")
  .max(1_000_000_000, "That quantity is too large.");

const productSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]).optional(),
  name: z
    .string()
    .trim()
    .min(1, "Enter a product name.")
    .max(160, "Product name is too long."),
  sku: z.string().trim().max(60, "SKU is too long.").optional(),
  category: z.string().trim().max(80, "Category is too long.").optional(),
  unit: z
    .string()
    .trim()
    .min(1, "Enter a unit such as pcs, bag or kg.")
    .max(20, "Unit is too long."),
  buying_price: amount,
  selling_price: amount,
  stock_quantity: z.coerce
    .number()
    .finite("Enter a valid quantity.")
    .min(0, "Quantity cannot be negative.")
    .max(1_000_000_000, "That quantity is too large.")
    .default(0),
  reorder_level: quantity,
});

function revalidateProductPaths() {
  revalidatePath("/app");
  revalidatePath("/app/products");
  revalidatePath("/app/reports");
}

export async function saveProduct(prevState, formData) {
  const { supabase, business, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can add or edit products." };
  }

  const parsed = productSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the product details.",
    };
  }

  const { id, name, sku, category, unit, buying_price, selling_price, stock_quantity, reorder_level } =
    parsed.data;

  const payload = {
    name,
    sku: sku || null,
    category: category || null,
    unit,
    buying_price,
    selling_price,
    reorder_level,
  };

  if (id) {
    const { error } = await supabase
      .from("products")
      .update(payload)
      .eq("id", id)
      .eq("business_id", business.id)
      .select("id")
      .single();

    if (error) {
      return { error: friendlyDbError(error) };
    }
  } else {
    const { data: inserted, error } = await supabase
      .from("products")
      .insert({
        ...payload,
        business_id: business.id,
        stock_quantity: 0,
      })
      .select("id")
      .single();

    if (error) {
      return { error: friendlyDbError(error) };
    }

    if (stock_quantity > 0) {
      const { error: stockError } = await supabase.rpc("adjust_stock", {
        p_product_id: inserted.id,
        p_new_quantity: stock_quantity,
        p_notes: "Opening stock",
      });

      if (stockError) {
        await supabase.from("products").delete().eq("id", inserted.id);
        return { error: friendlyDbError(stockError) };
      }
    }
  }

  revalidateProductPaths();
  return {
    success: true,
    message: id ? "Product updated." : "Product added.",
  };
}

export async function setProductActive(productId, active) {
  const { supabase, business, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can change product status." };
  }

  const id = z.string().uuid().safeParse(productId);
  if (!id.success) {
    return { error: "Invalid product." };
  }

  const { error } = await supabase
    .from("products")
    .update({ is_active: Boolean(active) })
    .eq("id", id.data)
    .eq("business_id", business.id);

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidateProductPaths();
  return { success: true };
}

export async function adjustProductStock({ productId, newQuantity, notes }) {
  const { supabase, role } = await requireBusiness();

  if (!canManage(role)) {
    return { error: "Only the owner or a manager can adjust stock." };
  }

  const parsed = z
    .object({
      productId: z.string().uuid(),
      newQuantity: z.coerce
        .number()
        .finite()
        .min(0, "Stock cannot be negative.")
        .max(1_000_000_000),
      notes: z.string().trim().max(300).optional(),
    })
    .safeParse({ productId, newQuantity, notes });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the stock amount.",
    };
  }

  const { error } = await supabase.rpc("adjust_stock", {
    p_product_id: parsed.data.productId,
    p_new_quantity: parsed.data.newQuantity,
    p_notes: parsed.data.notes || null,
  });

  if (error) {
    return { error: friendlyDbError(error) };
  }

  revalidateProductPaths();
  return { success: true, message: "Stock adjusted." };
}
