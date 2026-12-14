"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyRecordError } from "@/lib/records";

const amount = z.coerce
  .number()
  .finite("Enter a valid amount.")
  .positive("Amount must be greater than zero.")
  .max(1_000_000_000_000, "That amount is too large.");

const date = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

const recordFields = {
  title: z
    .string()
    .trim()
    .min(1, "Enter a title for this record.")
    .max(160, "Title is too long."),
  type: z.enum(["income", "expense"], {
    message: "Choose Income or Expense.",
  }),
  amount,
  date,
  description: z
    .string()
    .trim()
    .max(1000, "Description is too long.")
    .optional()
    .default(""),
};

const createSchema = z.object(recordFields);
const updateSchema = z.object({
  ...recordFields,
  id: z.string().uuid("That record could not be found."),
});
const deleteSchema = z.object({
  id: z.string().uuid("That record could not be found."),
});

function payload(values) {
  return {
    title: values.title,
    record_type: values.type,
    amount: values.amount,
    record_date: values.date,
    description: values.description || null,
  };
}

function revalidateRecordPages() {
  revalidatePath("/app");
  revalidatePath("/app/add");
  revalidatePath("/app/records");
}

export async function createRecord(prevState, formData) {
  const { supabase, user } = await requireUser("/app/add");
  const parsed = createSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message || "Check the record details.",
    };
  }

  const { error } = await supabase.from("business_records").insert({
    ...payload(parsed.data),
    user_id: user.id,
  });

  if (error) {
    return { status: "error", message: friendlyRecordError(error) };
  }

  revalidateRecordPages();
  return { status: "success", message: "Record saved successfully." };
}

export async function updateRecord(prevState, formData) {
  const { supabase, user } = await requireUser("/app/records");
  const parsed = updateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message || "Check the record details.",
    };
  }

  const { id, ...values } = parsed.data;
  const { data, error } = await supabase
    .from("business_records")
    .update(payload(values))
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .single();

  if (error || !data) {
    return {
      status: "error",
      message: error
        ? friendlyRecordError(error)
        : "That record could not be found.",
    };
  }

  revalidateRecordPages();
  return { status: "success", message: "Record updated." };
}

export async function deleteRecord(prevState, formData) {
  const { supabase, user } = await requireUser("/app/records");
  const parsed = deleteSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message || "That record could not be found.",
    };
  }

  const { data, error } = await supabase
    .from("business_records")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id")
    .single();

  if (error || !data) {
    return {
      status: "error",
      message: error
        ? friendlyRecordError(error)
        : "That record could not be found.",
    };
  }

  revalidateRecordPages();
  return { status: "success", message: "Record deleted." };
}
