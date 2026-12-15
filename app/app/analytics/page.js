import Link from "next/link";
import ReportsExplorer from "@/components/reports/ReportsExplorer";
import { requireUser } from "@/lib/auth";
import { todayInLagos } from "@/lib/records";
import { PlusIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Financial Reports",
  description:
    "Daily, weekly, monthly and yearly income, expense and profit and loss reports with CSV and PDF export.",
};

export default async function AnalyticsPage() {
  const { supabase, user } = await requireUser("/app/analytics");

  const { data: records, error } = await supabase
    .from("financial_records")
    .select("id, title, record_type, amount, record_date, description, category, payment_method, notes, status, person_name, created_at")
    .eq("user_id", user.id)
    .order("record_date", { ascending: false })
    .order("created_at", { ascending: false });

  const { data: categories } = await supabase
    .from("business_categories")
    .select("type, name")
    .eq("user_id", user.id)
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  return (
    <div className="simple-page">
      <div className="simple-page-head">
        <div>
          <p className="simple-kicker">Financial Reports</p>
          <h1>Every shilling, accounted for</h1>
          <p className="simple-subtitle">
            Daily, weekly, monthly and yearly reports from your own saved records. Filter by date, then export as CSV or PDF.
          </p>
        </div>
        <Link href="/app/add" className="btn btn-primary">
          <PlusIcon />
          Add Record
        </Link>
      </div>

      {error ? (
        <div className="simple-alert simple-alert-error" role="alert">
          Could not load your records. Please refresh and try again.
        </div>
      ) : null}

      <ReportsExplorer
        records={records || []}
        categories={categories || []}
        today={todayInLagos()}
      />
    </div>
  );
}
