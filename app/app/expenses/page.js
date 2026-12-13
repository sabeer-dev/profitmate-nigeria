import { requireBusiness } from "@/lib/auth";
import CloudExpensesManager from "@/components/cloud/CloudExpensesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Business expenses",
  description: "Record and review your business running costs.",
};

export default async function CloudExpensesPage() {
  const { supabase, business, user, role } = await requireBusiness();
  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("id,category,description,amount,expense_date,created_by,created_at")
    .eq("business_id", business.id)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <>
      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load expenses: {error.message}
        </p>
      ) : null}
      <CloudExpensesManager
        expenses={expenses || []}
        userId={user.id}
        canManage={role === "owner" || role === "manager"}
      />
    </>
  );
}
