import Link from "next/link";
import RecordsManager from "@/components/records/RecordsManager";
import { requireUser } from "@/lib/auth";
import { PlusIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Records",
  description: "Search, view, edit and delete your saved income and expense records.",
};

export default async function RecordsPage() {
  const { supabase, user } = await requireUser("/app/records");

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
          <p className="simple-kicker">My Records</p>
          <h1>All your saved records</h1>
          <p className="simple-subtitle">
            Search, filter, edit or delete any record. Changes are saved instantly.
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

      <RecordsManager records={records || []} categories={categories || []} />
    </div>
  );
}
