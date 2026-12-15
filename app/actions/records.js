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

const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .optional()
    .default("");

const recordType = z.enum(["income", "expense", "debt_in", "debt_out"], {
  message: "Choose Income, Expense, Debt In or Debt Out.",
});

const recordFields = {
  title: z
    .string()
    .trim()
    .min(1, "Enter a description for this record.")
    .max(160, "Description is too long."),
  type: recordType,
  amount,
  date,
  category: optionalText(60, "Category"),
  payment_method: optionalText(40, "Payment method"),
  person_name: optionalText(120, "Name"),
  status: z.enum(["pending", "settled"]).optional(),
  description: optionalText(1000, "Description"),
  notes: optionalText(1000, "Notes"),
};

const createSchema = z.object(recordFields);
const updateSchema = z.object({
  ...recordFields,
  id: z.string().uuid("That record could not be found."),
});
const deleteSchema = z.object({
  id: z.string().uuid("That record could not be found."),
  type: recordType.optional(),
});

const isDebt = (type) => type === "debt_in" || type === "debt_out";

const tableFor = (type) => {
  if (type === "income") return "income";
  if (type === "expense") return "expenses";
  return "debts";
};

const defaultCategory = {
  income: "Other income",
  expense: "Other expense",
  debt_in: "Other debt in",
  debt_out: "Other debt out",
};

function tablePayload(values, userId) {
  const shared = {
    description: values.title,
    amount: values.amount,
    category: values.category || defaultCategory[values.type],
    payment_method: values.payment_method || null,
    notes: values.notes || values.description || null,
    user_id: userId,
  };

  if (isDebt(values.type)) {
    return {
      ...shared,
      direction: values.type,
      person_name: values.person_name || null,
      status: values.status || "pending",
      transaction_date: values.date,
    };
  }

  if (values.type === "income") {
    return { ...shared, transaction_date: values.date };
  }

  return {
    ...shared,
    expense_date: values.date,
    created_by: userId,
  };
}

function revalidateRecordPages() {
  revalidatePath("/app");
  revalidatePath("/app/add");
  revalidatePath("/app/records");
  revalidatePath("/app/analytics");
}

async function findRecordType(supabase, userId, id) {
  const { data, error } = await supabase
    .from("financial_records")
    .select("record_type")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) return { error };
  return { type: data?.record_type || null };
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

  const { error } = await supabase
    .from(tableFor(parsed.data.type))
    .insert(tablePayload(parsed.data, user.id));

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
  const target = tableFor(values.type);
  const payload = tablePayload(values, user.id);

  const { data, error } = await supabase
    .from(target)
    .update(payload)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { status: "error", message: friendlyRecordError(error) };
  }

  if (!data) {
    // The type was changed. Move the record to its new table, keeping its id.
    const found = await findRecordType(supabase, user.id, id);
    if (found.error) {
      return { status: "error", message: friendlyRecordError(found.error) };
    }
    if (!found.type) {
      return { status: "error", message: "That record could not be found." };
    }

    const { error: deleteError } = await supabase
      .from(tableFor(found.type))
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      return { status: "error", message: friendlyRecordError(deleteError) };
    }

    const { error: insertError } = await supabase
      .from(target)
      .insert({ ...payload, id });

    if (insertError) {
      return { status: "error", message: friendlyRecordError(insertError) };
    }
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

  let type = parsed.data.type;

  if (!type) {
    const found = await findRecordType(supabase, user.id, parsed.data.id);
    if (found.error) {
      return { status: "error", message: friendlyRecordError(found.error) };
    }
    if (!found.type) {
      return { status: "error", message: "That record could not be found." };
    }
    type = found.type;
  }

  const { data, error } = await supabase
    .from(tableFor(type))
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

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
