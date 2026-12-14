import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import {
  addDays,
  getTotals,
  groupByDay,
  groupByMonth,
  inDateRange,
  startOfWeek,
  summarizePeriod,
  todayInLagos,
} from "@/lib/records";
import FinancialChart from "@/components/records/FinancialChart";
import { PlusIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Financial Analytics",
  description: "Daily, weekly, monthly and yearly income, expense and profit summaries.",
};

function groupByWeek(records, weeks = 8, endDate) {
  const endWeekStart = startOfWeek(endDate);
  const rows = [];

  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = addDays(endWeekStart, -7 * i);
    const end = addDays(start, 6);
    const totals = getTotals(records.filter((record) => inDateRange(record.record_date, start, end)));
    rows.push({
      key: start,
      label: `${start.slice(8)}/${start.slice(5, 7)} – ${end.slice(8)}/${end.slice(5, 7)}`,
      ...totals,
    });
  }

  return rows;
}

function groupByYear(records, years = 5, endDate) {
  const endYear = Number(endDate.slice(0, 4));
  const rows = [];

  for (let year = endYear - years + 1; year <= endYear; year += 1) {
    const totals = getTotals(
      records.filter((record) => record.record_date && Number(record.record_date.slice(0, 4)) === year),
    );
    rows.push({ key: String(year), label: String(year), ...totals });
  }

  return rows;
}

function PeriodCard({ label, totals, note }) {
  const profit = totals.profit;
  return (
    <article className="summary-card analytics-period-card">
      <p>{label}</p>
      <strong className={profit < 0 ? "is-loss-text" : "is-profit-text"}>
        {formatNaira(profit)}
      </strong>
      <small className="summary-note">
        {note || `Income ${formatNaira(totals.income)} · Expenses ${formatNaira(totals.expenses)}`}
      </small>
    </article>
  );
}

function SummaryTable({ rows, firstColumn }) {
  return (
    <div className="analytics-table-wrap">
      <table className="analytics-table">
        <thead>
          <tr>
            <th scope="col">{firstColumn}</th>
            <th scope="col">Income</th>
            <th scope="col">Expenses</th>
            <th scope="col">Profit / Loss</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label}</th>
              <td className="is-profit-text">{formatNaira(row.income)}</td>
              <td className="is-expense-text">{formatNaira(row.expenses)}</td>
              <td className={row.profit < 0 ? "is-expense-text" : "is-profit-text"}>
                {formatNaira(row.profit)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function AnalyticsPage() {
  const { supabase, user } = await requireUser("/app/analytics");

  const { data: records, error } = await supabase
    .from("business_records")
    .select("id, title, record_type, amount, record_date, description, category, payment_method, notes, created_at")
    .eq("user_id", user.id)
    .order("record_date", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = error ? [] : records || [];
  const today = todayInLagos();
  const todayTotals = summarizePeriod(rows, today, today);
  const weekStart = startOfWeek(today);
  const weekTotals = summarizePeriod(rows, weekStart, addDays(weekStart, 6));
  const monthTotals = summarizePeriod(rows, `${today.slice(0, 7)}-01`, today);
  const yearTotals = summarizePeriod(rows, `${today.slice(0, 4)}-01-01`, today);

  const dailyData = groupByDay(rows, 7, today).map((item) => ({
    key: item.date,
    label: item.date.slice(8),
    income: item.income,
    expenses: item.expenses,
    profit: item.profit,
  }));
  const monthlyData = groupByMonth(rows, 6, today);
  const weeklyRows = groupByWeek(rows, 8, today);
  const yearlyRows = groupByYear(rows, 5, today);

  return (
    <div className="simple-page">
      <div className="simple-page-head">
        <div>
          <p className="simple-kicker">Financial Analytics</p>
          <h1>Know exactly where your money goes</h1>
          <p className="simple-subtitle">
            Every figure below is calculated from your own saved records — nothing is estimated.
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

      <section className="analytics-periods" aria-label="Period summaries">
        <PeriodCard label="Today" totals={todayTotals} />
        <PeriodCard label="This week" totals={weekTotals} />
        <PeriodCard label="This month" totals={monthTotals} />
        <PeriodCard label="This year" totals={yearTotals} />
      </section>

      <div className="analytics-grid">
        <section className="simple-panel">
          <div className="simple-panel-head">
            <div>
              <h2>Daily summary</h2>
              <p>Income vs expenses for the last 7 days.</p>
            </div>
          </div>
          <FinancialChart data={dailyData} />
        </section>

        <section className="simple-panel">
          <div className="simple-panel-head">
            <div>
              <h2>Profit &amp; loss</h2>
              <p>Monthly result for the last 6 months.</p>
            </div>
          </div>
          <FinancialChart data={monthlyData} mode="profit" />
        </section>
      </div>

      <section className="simple-panel">
        <div className="simple-panel-head">
          <div>
            <h2>Weekly summary</h2>
            <p>Monday to Sunday, last 8 weeks.</p>
          </div>
        </div>
        <SummaryTable rows={weeklyRows} firstColumn="Week" />
      </section>

      <section className="simple-panel">
        <div className="simple-panel-head">
          <div>
            <h2>Yearly summary</h2>
            <p>Your last 5 years of records.</p>
          </div>
        </div>
        <SummaryTable rows={yearlyRows} firstColumn="Year" />
      </section>
    </div>
  );
}
