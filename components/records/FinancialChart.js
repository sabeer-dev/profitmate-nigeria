"use client";

import { formatNaira } from "@/lib/format";

/**
 * Lightweight CSS bar chart.
 * - mode="income-expense" renders paired income and expense bars.
 * - mode="profit" renders diverging profit/loss bars around a zero line.
 */
export default function FinancialChart({ data, mode = "income-expense" }) {
  if (mode === "profit") {
    const max = Math.max(1, ...data.map((item) => Math.abs(item.profit || 0)));

    return (
      <div className="diverging-chart" role="img" aria-label="Profit and loss chart">
        {data.map((item) => {
          const profit = Number(item.profit) || 0;
          const height = Math.max(profit === 0 ? 0 : 2, (Math.abs(profit) / max) * 50);
          return (
            <div key={item.key} className="diverging-group">
              <div className="diverging-track">
                <span
                  className={`diverging-bar ${profit < 0 ? "is-loss" : "is-profit"}`}
                  style={
                    profit < 0
                      ? { top: "50%", height: `${height}%` }
                      : { bottom: "50%", height: `${height}%` }
                  }
                  title={`${item.label}: ${formatNaira(profit)}`}
                >
                  <span className="sr-only">
                    {item.label}: {profit < 0 ? "loss" : "profit"} {formatNaira(Math.abs(profit))}
                  </span>
                </span>
              </div>
              <span className="bar-label">{item.label}</span>
            </div>
          );
        })}
      </div>
    );
  }

  const max = Math.max(1, ...data.flatMap((item) => [item.income || 0, item.expenses || 0]));

  return (
    <div className="chart-wrap">
      <div className="chart-legend">
        <span><i className="legend-dot is-income" />Income</span>
        <span><i className="legend-dot is-expense" />Expenses</span>
      </div>
      <div className="bars-chart" role="img" aria-label="Income versus expenses chart">
        {data.map((item) => (
          <div key={item.key} className="bars-group">
            <div className="bars-pair">
              <div
                className="bar is-income"
                style={{ height: `${((item.income || 0) / max) * 100}%` }}
                title={`Income ${formatNaira(item.income || 0)}`}
              >
                <span className="sr-only">Income {formatNaira(item.income || 0)}</span>
              </div>
              <div
                className="bar is-expense"
                style={{ height: `${((item.expenses || 0) / max) * 100}%` }}
                title={`Expenses ${formatNaira(item.expenses || 0)}`}
              >
                <span className="sr-only">Expenses {formatNaira(item.expenses || 0)}</span>
              </div>
            </div>
            <span className="bar-label">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
