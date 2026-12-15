import Link from "next/link";
import RecordForm from "@/components/records/RecordForm";
import { requireUser } from "@/lib/auth";
import { todayInLagos } from "@/lib/records";
import { ArrowRightIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Add Record",
  description: "Save a new income or expense record.",
};

export default async function AddRecordPage() {
  const { supabase, user } = await requireUser("/app/add");
  const { data: categories } = await supabase
    .from("business_categories")
    .select("type, name")
    .eq("user_id", user.id)
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  return (
    <div className="simple-page simple-page-narrow">
      <div className="simple-page-head">
        <div>
          <p className="simple-kicker">Add Record</p>
          <h1>Record money in or out</h1>
          <p className="simple-subtitle">
            Save a professional transaction record with amount, category, date, and payment method.
          </p>
        </div>
        <Link href="/app/records" className="simple-text-link">
          My records <ArrowRightIcon />
        </Link>
      </div>

      <section className="simple-panel simple-form-panel">
        <RecordForm today={todayInLagos()} categories={categories || []} />
      </section>
    </div>
  );
}
