"use client";

import { useMemo, useState } from "react";
import FinancialChart from "@/components/records/FinancialChart";
import { formatNaira } from "@/lib/format";
import {
  addDays,
  filterRecords,
  formatRecordDate,
  getTotals,
  groupByDay,
  groupByMonth,
  recordsToCsv,
  startOfWeek,
  summarizePeriod,
  toAmount,
} from "@/lib/records";
import {
  ReceiptIcon,
  ResetIcon,
  ShareIcon,
  WalletIcon,
} from "@/components/Icons";

function amountTone(type) {
  if (type === "income") return "is-profit-text";
  if (type === "expense") return "is-expense-text";
  return type === "debt_in" ? "is-debt-in-text" : "is-debt-out-text";
}

function amountSign(type) {
  return type === "income" || type === "debt_in" ? "+" : "-";
}

function groupByWeek(records, weeks = 8, endDate) {
  const endWeekStart = startOfWeek(endDate);
  const rows = [];

  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = addDays(endWeekStart, -7 * i);
    const end = addDays(start, 6);
    const totals = getTotals(
      records.filter((record) => record.record_date >= start && record.record_date <= end),
    );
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
      records.filter(
        (record) =>
          record.record_date && Number(record.record_date.slice(0, 4)) === year,
      ),
    );
    rows.push({ key: String(year), label: String(year), ...totals });
  }

  return rows;
}

function SummaryCard({ label, totals }) {
  const profit = totals.profit;
  return (
    <article className="summary-card analytics-period-card">
      <p>{label}</p>
      <strong className={profit < 0 ? "is-loss-text" : "is-profit-text"}>
        {formatNaira(profit)}
      </strong>
      <small className="summary-note">
        In {formatNaira(totals.income)} · Out {formatNaira(totals.expenses)} · Debt {formatNaira(totals.netDebt)}
      </small>
    </article>
  );
}

function SummaryTable({ title, description, rows, firstColumn }) {
  return (
    <section className="simple-panel report-panel">
      <div className="simple-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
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
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="table-empty">No records in this period.</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.label}</th>
                  <td className="is-profit-text">{formatNaira(row.income)}</td>
                  <td className="is-expense-text">{formatNaira(row.expenses)}</td>
                  <td className={row.profit < 0 ? "is-expense-text" : "is-profit-text"}>
                    {row.profit < 0 ? `Loss ${formatNaira(Math.abs(row.profit))}` : `Profit ${formatNaira(row.profit)}`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function HistoryTable({ title, records, emptyMessage }) {
  return (
    <section className="simple-panel report-panel">
      <div className="simple-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{records.length} transaction{records.length === 1 ? "" : "s"} in the selected filter.</p>
        </div>
      </div>
      <div className="analytics-table-wrap">
        <table className="analytics-table history-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Description</th>
              <th scope="col">Category</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={4} className="table-empty">{emptyMessage}</td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id}>
                  <td>{formatRecordDate(record.record_date)}</td>
                  <td>
                    <strong>{record.title}</strong>
                    {record.notes ? <small className="history-note">{record.notes}</small> : null}
                  </td>
                  <td>{record.category || "—"}</td>
                  <td className={amountTone(record.record_type)}>
                    {amountSign(record.record_type)}
                    {formatNaira(toAmount(record.amount))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ReportsExplorer({ records, categories = [], today }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const categoryOptions = useMemo(() => {
    const values = new Set(categories.map((item) => item.name));
    records.forEach((record) => {
      if (record.category) values.add(record.category);
    });
    return Array.from(values).sort();
  }, [categories, records]);

  const filtered = useMemo(
    () => filterRecords(records, { query, type, from, to, category }),
    [records, query, type, from, to, category],
  );

  const totals = getTotals(filtered);
  const chartEnd = to || today;
  const todayTotals = summarizePeriod(filtered, today, today);
  const weekStart = startOfWeek(today);
  const weekTotals = summarizePeriod(filtered, weekStart, addDays(weekStart, 6));
  const monthTotals = summarizePeriod(filtered, `${today.slice(0, 7)}-01`, today);
  const yearTotals = summarizePeriod(filtered, `${today.slice(0, 4)}-01-01`, today);

  const dailyData = groupByDay(filtered, 7, chartEnd).map((item) => ({
    key: item.date,
    label: item.date.slice(8),
    income: item.income,
    expenses: item.expenses,
    profit: item.profit,
  }));
  const monthlyData = groupByMonth(filtered, 6, chartEnd);
  const dailyRows = groupByDay(filtered, 14, chartEnd).reverse();
  const weeklyRows = groupByWeek(filtered, 8, chartEnd).reverse();
  const monthlyRows = groupByMonth(filtered, 12, chartEnd).reverse();
  const yearlyRows = groupByYear(filtered, 5, chartEnd).reverse();
  const incomeHistory = filtered.filter((record) => record.record_type === "income");
  const expenseHistory = filtered.filter((record) => record.record_type === "expense");
  const debtInHistory = filtered.filter((record) => record.record_type === "debt_in");
  const debtOutHistory = filtered.filter((record) => record.record_type === "debt_out");

  function resetFilters() {
    setFrom("");
    setTo("");
    setType("all");
    setCategory("all");
    setQuery("");
  }

  function exportCsv() {
    const heading = [
      "# ProfitMate Nigeria financial report",
      `Period,${from || "all"} to ${to || "all"}`,
      `Type filter,${type}`,
      `Total income,${totals.income.toFixed(2)}`,
      `Total expenses,${totals.expenses.toFixed(2)}`,
      `Net result,${totals.profit.toFixed(2)}`,
      `Total debt in,${totals.debtIn.toFixed(2)}`,
      `Total debt out,${totals.debtOut.toFixed(2)}`,
      `Net debt position,${totals.netDebt.toFixed(2)}`,
      "",
    ].join("\n");
    const blob = new Blob([`${heading}\n${recordsToCsv(filtered)}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `profitmate-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    window.print();
  }

  return (
    <div className="reports-explorer">
      <section className="simple-panel reports-controls" aria-label="Report filters">
        <div className="records-toolbar records-toolbar-rich">
          <div className="search-wrap">
            <ReceiptIcon />
            <input
              type="search"
              className="input search-input"
              placeholder="Search report descriptions"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search report descriptions"
            />
          </div>
          <div className="filter-pills" aria-label="Filter by type">
            {[
              ["all", "All"],
              ["income", "Income"],
              ["expense", "Expense"],
              ["debt_in", "Debt In"],
              ["debt_out", "Debt Out"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`filter-pill ${type === value ? "is-active" : ""}`}
                onClick={() => setType(value)}
                aria-pressed={type === value}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="records-filters">
          <label className="filter-field">
            <span>From</span>
            <input className="input" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <label className="filter-field">
            <span>To</span>
            <input className="input" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
          <label className="filter-field">
            <span>Category</span>
            <select className="input" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {categoryOptions.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>
          <div className="filter-actions">
            <button type="button" className="btn btn-ghost btn-small" onClick={resetFilters}>
              <ResetIcon /> Reset
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={exportCsv}>
              <ShareIcon /> Export CSV
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={exportPdf}>
              <ReceiptIcon /> Export PDF
            </button>
          </div>
        </div>

        <div className="records-summary-strip">
          <span><strong>{filtered.length}</strong> transactions</span>
          <span>Income: <strong className="is-income-text">{formatNaira(totals.income)}</strong></span>
          <span>Expenses: <strong className="is-expense-text">{formatNaira(totals.expenses)}</strong></span>
          <span>
            Net:{" "}
            <strong className={totals.profit < 0 ? "is-expense-text" : "is-income-text"}>
              {totals.profit < 0 ? `Loss ${formatNaira(Math.abs(totals.profit))}` : `Profit ${formatNaira(totals.profit)}`}
            </strong>
          </span>
          <span>Debt In: <strong className="is-debt-in-text">{formatNaira(totals.debtIn)}</strong></span>
          <span>Debt Out: <strong className="is-debt-out-text">{formatNaira(totals.debtOut)}</strong></span>
          <span>Net Debt: <strong className={totals.netDebt < 0 ? "is-debt-out-text" : "is-debt-in-text"}>{formatNaira(totals.netDebt)}</strong></span>
        </div>
      </section>

      <section className="analytics-periods" aria-label="Period summaries">
        <SummaryCard label="Today" totals={todayTotals} />
        <SummaryCard label="This week" totals={weekTotals} />
        <SummaryCard label="This month" totals={monthTotals} />
        <SummaryCard label="This year" totals={yearTotals} />
      </section>

      <div className="analytics-grid">
        <section className="simple-panel">
          <div className="simple-panel-head">
            <div>
              <h2>Daily income vs expenses</h2>
              <p>Last 7 days in the selected filter.</p>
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
            <span className="report-wallet-icon"><WalletIcon /></span>
          </div>
          <FinancialChart data={monthlyData} mode="profit" />
        </section>
      </div>

      <SummaryTable
        title="Daily report"
        description="Last 14 days, including days without transactions."
        rows={dailyRows.map((row) => ({
          ...row,
          key: row.date,
          label: formatRecordDate(row.date),
        }))}
        firstColumn="Date"
      />
      <SummaryTable
        title="Weekly report"
        description="Monday to Sunday, last 8 weeks."
        rows={weeklyRows}
        firstColumn="Week"
      />
      <SummaryTable
        title="Monthly report"
        description="Last 12 months."
        rows={monthlyRows}
        firstColumn="Month"
      />
      <SummaryTable
        title="Yearly report"
        description="Last 5 years."
        rows={yearlyRows}
        firstColumn="Year"
      />

      <HistoryTable
        title="Income history"
        records={incomeHistory}
        emptyMessage="No income in the selected filter."
      />
      <HistoryTable
        title="Expense history"
        records={expenseHistory}
        emptyMessage="No expenses in the selected filter."
      />
      <HistoryTable
        title="Debt In history"
        records={debtInHistory}
        emptyMessage="No Debt In records in the selected filter."
      />
      <HistoryTable
        title="Debt Out history"
        records={debtOutHistory}
        emptyMessage="No Debt Out records in the selected filter."
      />
    </div>
  );
}
