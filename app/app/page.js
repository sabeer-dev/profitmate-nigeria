import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import {
  formatRecordDate,
  getTotals,
  groupByMonth,
  recordTypeLabel,
  summarizePeriod,
  todayInLagos,
} from "@/lib/records";
import FinancialChart from "@/components/records/FinancialChart";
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
  description: "See your income, expenses, profit and recent transactions.",
};

function StatCard({ label, value, icon, tone = "" }) {
  return (
    <article className={`summary-card ${tone}`.trim()}>
      <span className="summary-icon">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
    </article>
  );
}

function BarsChart({ data }) {
  return <FinancialChart data={data} />;
}

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser("/app");

  const { data: records, error } = await supabase
    .from("business_records")
    .select("id,title,record_type,amount,record_date,description,category,payment_method,notes,created_at")
    .eq("user_id", user.id)
    .order("record_date", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = error ? [] : records || [];
  const totals = getTotals(rows);
  const today = todayInLagos();
  const todayTotals = summarizePeriod(rows, today, today);
  const monthStart = today.slice(0, 7) + "-01";
  const monthTotals = summarizePeriod(rows, monthStart, today);
  const chartData = groupByMonth(rows, 6, today);
  const recent = rows.slice(0, 6);
  const firstName = (profile?.full_name || user.email || "").split(" ")[0];

  return (
    <div className="simple-page">
      <div className="simple-page-head">
        <div>
          <p className="simple-kicker">Dashboard</p>
          <h1>{firstName ? `Hello, ${firstName}` : "Your business at a glance"}</h1>
          <p className="simple-subtitle">
            Real totals from your saved records. Every change updates automatically.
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
        <StatCard label="Total Income" value={formatNaira(totals.income)} icon={<TrendUpIcon />} tone="summary-income" />
        <StatCard label="Total Expenses" value={formatNaira(totals.expenses)} icon={<TrendDownIcon />} tone="summary-expense" />
        <article className={`summary-card summary-profit ${totals.profit < 0 ? "is-loss" : ""}`}>
          <span className="summary-icon"><WalletIcon /></span>
          <p>{totals.profit < 0 ? "Total Loss" : "Total Profit"}</p>
          <strong>{formatNaira(totals.profit < 0 ? Math.abs(totals.profit) : totals.profit)}</strong>
          <small className="summary-note">{totals.profit < 0 ? "Expenses are more than income" : "Income minus expenses"}</small>
        </article>
        <StatCard label="Total Transactions" value={String(totals.count)} icon={<ReceiptIcon />} />
        <StatCard label="Today's Income" value={formatNaira(todayTotals.income)} icon={<TrendUpIcon />} tone="summary-income" />
        <StatCard label="Today's Expenses" value={formatNaira(todayTotals.expenses)} icon={<TrendDownIcon />} tone="summary-expense" />
        <article className={`summary-card ${monthTotals.profit < 0 ? "summary-expense" : "summary-income"}`}>
          <span className="summary-icon"><WalletIcon /></span>
          <p>Monthly Profit</p>
          <strong className={monthTotals.profit < 0 ? "is-loss-text" : "is-profit-text"}>
            {formatNaira(monthTotals.profit)}
          </strong>
          <small className="summary-note">
            {monthTotals.profit < 0 ? "Loss this month" : "Profit this month"}
          </small>
        </article>
      </section>

      <div className="dashboard-panels">
        <section className="simple-panel">
          <div className="simple-panel-head">
            <div>
              <h2>Income vs expenses</h2>
              <p>Last 6 months from your records.</p>
            </div>
            <div className="month-profit-pill">
              <span>Monthly profit</span>
              <strong className={monthTotals.profit < 0 ? "is-loss" : "is-profit"}>
                {formatNaira(monthTotals.profit)}
              </strong>
            </div>
          </div>
          <BarsChart data={chartData} />
        </section>

        <section className="simple-panel">
          <div className="simple-panel-head">
            <div>
              <h2>Recent transactions</h2>
              <p>Your latest saved records.</p>
            </div>
            {rows.length > 0 ? (
              <Link href="/app/records" className="simple-text-link">
                View all <ArrowRightIcon />
              </Link>
            ) : null}
          </div>

          {recent.length === 0 ? (
            <div className="simple-empty">
              <span className="simple-empty-icon"><ReceiptIcon /></span>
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
                  <span className={`record-dot ${record.record_type === "income" ? "is-income" : "is-expense"}`} aria-hidden="true" />
                  <div className="recent-copy">
                    <strong>{record.title}</strong>
                    <span>
                      {recordTypeLabel(record.record_type)}
                      {record.category ? ` · ${record.category}` : ""}
                      {" · "}
                      {formatRecordDate(record.record_date)}
                    </span>
                  </div>
                  <strong className={`recent-amount ${record.record_type === "income" ? "is-income" : "is-expense"}`}>
                    {record.record_type === "income" ? "+" : "-"}
                    {formatNaira(record.amount)}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
