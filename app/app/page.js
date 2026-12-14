import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import {
  formatRecordDate,
  recordTypeLabel,
  sumRecords,
} from "@/lib/records";
import {
  ArrowRightIcon,
  PlusIcon,
  ReceiptIcon,
  TrendDownIcon,
  TrendUpIcon,
  WalletIcon,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard",
  description: "See your total income, expenses and profit at a glance.",
};

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser("/app");

  const { data: records, error } = await supabase
    .from("business_records")
    .select("id, title, record_type, amount, record_date, description, created_at")
    .eq("user_id", user.id)
    .order("record_date", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = error ? [] : records || [];
  const income = sumRecords(rows, "income");
  const expenses = sumRecords(rows, "expense");
  const profit = income - expenses;
  const recent = rows.slice(0, 5);
  const firstName = (profile?.full_name || user.email || "").split(" ")[0];

  return (
    <div className="simple-page">
      <div className="simple-page-head">
        <div>
          <p className="simple-kicker">Dashboard</p>
          <h1>{firstName ? `Hello, ${firstName}` : "Your business at a glance"}</h1>
          <p className="simple-subtitle">
            Every record is saved to your Google account and counted automatically.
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

      <section className="summary-grid" aria-label="Business summary">
        <article className="summary-card summary-income">
          <span className="summary-icon">
            <TrendUpIcon />
          </span>
          <p>Total Income</p>
          <strong>{formatNaira(income)}</strong>
        </article>

        <article className="summary-card summary-expense">
          <span className="summary-icon">
            <TrendDownIcon />
          </span>
          <p>Total Expenses</p>
          <strong>{formatNaira(expenses)}</strong>
        </article>

        <article className={`summary-card summary-profit ${profit < 0 ? "is-loss" : ""}`}>
          <span className="summary-icon">
            <WalletIcon />
          </span>
          <p>{profit < 0 ? "Total Loss" : "Total Profit"}</p>
          <strong>{formatNaira(profit < 0 ? Math.abs(profit) : profit)}</strong>
          <small className="summary-note">
            {profit < 0 ? "Expenses are more than income" : "Income minus expenses"}
          </small>
        </article>
      </section>

      <section className="simple-panel">
        <div className="simple-panel-head">
          <div>
            <h2>Recent records</h2>
            <p>Your five latest entries.</p>
          </div>
          {rows.length > 0 ? (
            <Link href="/app/records" className="simple-text-link">
              View all <ArrowRightIcon />
            </Link>
          ) : null}
        </div>

        {recent.length === 0 ? (
          <div className="simple-empty">
            <span className="simple-empty-icon">
              <ReceiptIcon />
            </span>
            <h2>No records yet</h2>
            <p>Add your first income or expense to see your totals grow.</p>
            <Link href="/app/add" className="btn btn-primary">
              <PlusIcon />
              Add your first record
            </Link>
          </div>
        ) : (
          <ul className="recent-list">
            {recent.map((record) => (
              <li key={record.id} className="recent-item">
                <span
                  className={`record-dot ${
                    record.record_type === "income" ? "is-income" : "is-expense"
                  }`}
                  aria-hidden="true"
                />
                <div className="recent-copy">
                  <strong>{record.title}</strong>
                  <span>
                    {recordTypeLabel(record.record_type)} ·{" "}
                    {formatRecordDate(record.record_date)}
                  </span>
                </div>
                <strong
                  className={`recent-amount ${
                    record.record_type === "income" ? "is-income" : "is-expense"
                  }`}
                >
                  {record.record_type === "income" ? "+" : "−"}
                  {formatNaira(record.amount)}
                </strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
