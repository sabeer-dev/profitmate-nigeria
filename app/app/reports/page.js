import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  formatQuantity,
  getMonthRange,
  paymentMethodLabel,
  todayInputValue,
} from "@/lib/cloud";
import { ReportIcon } from "@/components/cloud/CloudIcons";
import {
  ChartIcon,
  ReceiptIcon,
  TrendUpIcon,
  WalletIcon,
} from "@/components/Icons";
import PrintButton from "@/components/cloud/PrintButton";
import ExportCsvButton from "@/components/cloud/ExportCsvButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profit report",
  description: "Filter sales, costs and expenses to see your real profit.",
};

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function buildDailySeries(from, to, sales) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const series = [];
  const cursor = new Date(start);
  let guard = 0;

  while (cursor <= end && guard < 370) {
    const date = todayInputValue(cursor);
    const daySales = sales.filter((sale) => sale.sale_date === date);
    series.push({
      key: date,
      label: cursor.toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
      }),
      revenue: daySales.reduce(
        (total, sale) => total + toNumber(sale.total_revenue),
        0,
      ),
      profit: daySales.reduce(
        (total, sale) => total + toNumber(sale.net_profit),
        0,
      ),
    });
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  return series;
}

function buildMonthlySeries(from, to, sales) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const series = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  let guard = 0;

  while (cursor <= end && guard < 60) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    const monthSales = sales.filter(
      (sale) => String(sale.sale_date).slice(0, 7) === key,
    );
    series.push({
      key,
      label: cursor.toLocaleDateString("en-NG", {
        month: "short",
        year: "2-digit",
      }),
      revenue: monthSales.reduce(
        (total, sale) => total + toNumber(sale.total_revenue),
        0,
      ),
      profit: monthSales.reduce(
        (total, sale) => total + toNumber(sale.net_profit),
        0,
      ),
    });
    cursor.setMonth(cursor.getMonth() + 1);
    guard += 1;
  }

  return series;
}

function shiftMonth(date, offset) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

export default async function ReportsPage({ searchParams }) {
  const { supabase, business } = await requireBusiness();
  const params = await searchParams;
  const currentMonth = getMonthRange();

  let from = validDate(params?.from) ? params.from : currentMonth.start;
  let to = validDate(params?.to) ? params.to : currentMonth.end;

  if (new Date(`${from}T00:00:00`) > new Date(`${to}T00:00:00`)) {
    const swap = from;
    from = to;
    to = swap;
  }

  const [salesResult, expensesResult, purchasesResult] = await Promise.all([
    supabase
      .from("sales")
      .select(
        "id,customer_name,sale_date,payment_method,status,total_revenue,total_cost,additional_expenses,net_profit",
      )
      .eq("business_id", business.id)
      .eq("status", "completed")
      .gte("sale_date", from)
      .lte("sale_date", to)
      .order("sale_date", { ascending: true }),
    supabase
      .from("expenses")
      .select("id,category,description,amount,expense_date")
      .eq("business_id", business.id)
      .gte("expense_date", from)
      .lte("expense_date", to)
      .order("expense_date", { ascending: true }),
    supabase
      .from("purchases")
      .select("id,total_cost,purchase_date,status")
      .eq("business_id", business.id)
      .gte("purchase_date", from)
      .lte("purchase_date", to),
  ]);

  const sales = salesResult.data || [];
  const expenses = expensesResult.data || [];
  const purchases = purchasesResult.data || [];
  const saleIds = sales.map((sale) => sale.id);

  const itemsResult = saleIds.length
    ? await supabase
        .from("sale_items")
        .select("sale_id,product_id,product_name,quantity,line_revenue,line_cost")
        .in("sale_id", saleIds)
    : { data: [], error: null };

  const saleItems = itemsResult.data || [];
  const loadError = [
    salesResult.error,
    expensesResult.error,
    purchasesResult.error,
    itemsResult.error,
  ].find(Boolean);

  const revenue = sales.reduce(
    (total, sale) => total + toNumber(sale.total_revenue),
    0,
  );
  const costOfGoods = sales.reduce(
    (total, sale) => total + toNumber(sale.total_cost),
    0,
  );
  const saleExpenses = sales.reduce(
    (total, sale) => total + toNumber(sale.additional_expenses),
    0,
  );
  const operatingExpenses = expenses.reduce(
    (total, expense) => total + toNumber(expense.amount),
    0,
  );
  const grossProfit = revenue - costOfGoods;
  const netProfit = grossProfit - saleExpenses - operatingExpenses;
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const netMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;
  const averageSale = sales.length ? revenue / sales.length : 0;
  const purchaseTotal = purchases.reduce(
    (total, purchase) => total + toNumber(purchase.total_cost),
    0,
  );

  const rangeDays =
    Math.round(
      (new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) /
        86_400_000,
    ) + 1;
  const series =
    rangeDays <= 62
      ? buildDailySeries(from, to, sales)
      : buildMonthlySeries(from, to, sales);
  const seriesMax = Math.max(...series.map((point) => point.revenue), 1);

  const topProducts = Object.values(
    saleItems.reduce((result, item) => {
      const key = item.product_name || "Unknown product";
      const current = result[key] || {
        name: key,
        quantity: 0,
        revenue: 0,
        profit: 0,
      };
      current.quantity += toNumber(item.quantity);
      current.revenue += toNumber(item.line_revenue);
      current.profit +=
        toNumber(item.line_revenue) - toNumber(item.line_cost);
      result[key] = current;
      return result;
    }, {}),
  )
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const expenseCategories = Object.entries(
    expenses.reduce((result, expense) => {
      const key = expense.category || "Other";
      result[key] = (result[key] || 0) + toNumber(expense.amount);
      return result;
    }, {}),
  )
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const paymentTotals = Object.entries(
    sales.reduce((result, sale) => {
      const key = sale.payment_method || "other";
      result[key] = (result[key] || 0) + toNumber(sale.total_revenue);
      return result;
    }, {}),
  )
    .map(([method, amount]) => ({ method, amount }))
    .sort((a, b) => b.amount - a.amount);

  const lastMonthStart = shiftMonth(new Date(), -1);
  const lastMonth = getMonthRange(lastMonthStart);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const quickRanges = [
    { label: "This month", from: currentMonth.start, to: currentMonth.end },
    { label: "Last month", from: lastMonth.start, to: lastMonth.end },
    { label: "Last 7 days", from: todayInputValue(sevenDaysAgo), to: todayInputValue() },
    { label: "This year", from: `${new Date().getFullYear()}-01-01`, to: todayInputValue() },
  ];

  return (
    <div className="cloud-manager cloud-report">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><ReportIcon /> Reports</span>
          <h1>Profit report</h1>
          <p>
            {formatDate(from)} to {formatDate(to)}. Revenue, cost of goods, sale
            expenses and business expenses are combined into net profit.
          </p>
        </div>
        <div className="cloud-head-actions">
          <PrintButton />
          <ExportCsvButton
            filename={`profit-report-${from}-to-${to}.csv`}
            columns={[
              "Date",
              "Customer",
              "Payment method",
              "Revenue",
              "Cost of goods",
              "Sale expenses",
              "Net profit",
            ]}
            rows={sales.map((sale) => [
              sale.sale_date,
              sale.customer_name || "Walk-in",
              paymentMethodLabel(sale.payment_method),
              toNumber(sale.total_revenue).toFixed(2),
              toNumber(sale.total_cost).toFixed(2),
              toNumber(sale.additional_expenses).toFixed(2),
              toNumber(sale.net_profit).toFixed(2),
            ])}
          />
        </div>
      </div>

      {loadError ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Some report data could not be loaded: {loadError.message}
        </p>
      ) : null}

      <form className="cloud-report-filter" method="get" action="/app/reports">
        <div className="field">
          <label htmlFor="report-from">From</label>
          <input id="report-from" name="from" type="date" className="input" defaultValue={from} />
        </div>
        <div className="field">
          <label htmlFor="report-to">To</label>
          <input id="report-to" name="to" type="date" className="input" defaultValue={to} />
        </div>
        <button type="submit" className="btn btn-primary">Apply dates</button>
        <div className="cloud-report-quick">
          {quickRanges.map((range) => (
            <Link
              key={range.label}
              href={`/app/reports?from=${range.from}&to=${range.to}`}
              className={
                range.from === from && range.to === to
                  ? "cloud-chip is-active"
                  : "cloud-chip"
              }
            >
              {range.label}
            </Link>
          ))}
        </div>
      </form>

      <div className="dashboard-stats cloud-stats">
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon"><TrendUpIcon /></span>
          <span>Revenue</span>
          <strong>{formatNaira(revenue)}</strong>
          <small>{sales.length} completed sale{sales.length === 1 ? "" : "s"}</small>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon"><ChartIcon /></span>
          <span>Gross profit</span>
          <strong>{formatNaira(grossProfit)}</strong>
          <small>{margin.toFixed(1)}% gross margin</small>
        </article>
        <article className={`dashboard-stat ${netProfit < 0 ? "is-negative" : ""}`}>
          <span className="dashboard-stat-icon"><ReceiptIcon /></span>
          <span>Net profit</span>
          <strong>{formatNaira(netProfit)}</strong>
          <small>{netMargin.toFixed(1)}% net margin</small>
        </article>
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon"><WalletIcon /></span>
          <span>Total expenses</span>
          <strong>{formatNaira(saleExpenses + operatingExpenses)}</strong>
          <small>{formatNaira(operatingExpenses)} business costs</small>
        </article>
      </div>

      <div className="cloud-report-grid">
        <section className="cloud-panel cloud-chart-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Revenue trend</h2>
              <p>Average sale: {formatNaira(averageSale)}</p>
            </div>
          </div>
          {series.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <p>No sales in this date range.</p>
            </div>
          ) : (
            <div className="cloud-chart" role="img" aria-label="Revenue trend for the selected period">
              <div className="cloud-chart-bars">
                {series.map((point) => (
                  <div className="cloud-chart-column" key={point.key}>
                    <div className="cloud-chart-track">
                      <span
                        className="cloud-chart-bar"
                        style={{
                          height: `${Math.max((point.revenue / seriesMax) * 100, 4)}%`,
                        }}
                        title={`${point.label}: ${formatNaira(point.revenue)} revenue, ${formatNaira(point.profit)} profit`}
                      />
                    </div>
                    <small>{point.label}</small>
                    <span className="cloud-chart-value">
                      {point.revenue > 0 ? formatNaira(point.revenue) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Profit breakdown</h2>
              <p>How revenue becomes net profit</p>
            </div>
          </div>
          <dl className="cloud-profit-breakdown">
            <div><dt>Revenue</dt><dd>{formatNaira(revenue)}</dd></div>
            <div><dt>Cost of goods sold</dt><dd>− {formatNaira(costOfGoods)}</dd></div>
            <div className="is-total"><dt>Gross profit</dt><dd>{formatNaira(grossProfit)}</dd></div>
            <div><dt>Sale expenses</dt><dd>− {formatNaira(saleExpenses)}</dd></div>
            <div><dt>Business expenses</dt><dd>− {formatNaira(operatingExpenses)}</dd></div>
            <div className={`is-total ${netProfit < 0 ? "is-negative" : ""}`}>
              <dt>Net profit</dt><dd>{formatNaira(netProfit)}</dd>
            </div>
          </dl>
          <p className="cloud-note">
            Purchases in this period: {formatNaira(purchaseTotal)} across{" "}
            {purchases.length} record{purchases.length === 1 ? "" : "s"}. A
            purchase adds stock; it affects profit when the stock is sold.
          </p>
        </section>
      </div>

      <div className="cloud-report-grid">
        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Top products</h2>
              <p>By revenue in the selected period</p>
            </div>
          </div>
          {topProducts.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <p>No product sales in this range.</p>
            </div>
          ) : (
            <div className="cloud-table-wrap">
              <table className="cloud-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="is-numeric">Qty</th>
                    <th className="is-numeric">Revenue</th>
                    <th className="is-numeric">Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product) => (
                    <tr key={product.name}>
                      <td>{product.name}</td>
                      <td className="is-numeric">{formatQuantity(product.quantity)}</td>
                      <td className="is-numeric">{formatNaira(product.revenue)}</td>
                      <td className={`is-numeric ${product.profit < 0 ? "is-negative" : "is-positive"}`}>
                        {formatNaira(product.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Expenses by category</h2>
              <p>{formatNaira(operatingExpenses)} in business expenses</p>
            </div>
          </div>
          {expenseCategories.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <p>No business expenses in this range.</p>
            </div>
          ) : (
            <ul className="cloud-category-bars">
              {expenseCategories.map((category) => {
                const width = Math.max(
                  (category.amount / Math.max(expenseCategories[0].amount, 1)) * 100,
                  3,
                );
                return (
                  <li key={category.category}>
                    <div>
                      <span>{category.category}</span>
                      <strong>{formatNaira(category.amount)}</strong>
                    </div>
                    <span className="cloud-category-track">
                      <span style={{ width: `${width}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Payment methods</h2>
            <p>Revenue collected by payment type</p>
          </div>
        </div>
        {paymentTotals.length === 0 ? (
          <div className="cloud-empty cloud-empty-compact">
            <p>No payments recorded in this range.</p>
          </div>
        ) : (
          <div className="cloud-payment-grid">
            {paymentTotals.map((payment) => (
              <div key={payment.method}>
                <span>{paymentMethodLabel(payment.method)}</span>
                <strong>{formatNaira(payment.amount)}</strong>
                <small>
                  {revenue > 0
                    ? `${((payment.amount / revenue) * 100).toFixed(1)}% of revenue`
                    : ""}
                </small>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Sales in this period</h2>
            <p>{sales.length} completed sale{sales.length === 1 ? "" : "s"}</p>
          </div>
        </div>
        {sales.length === 0 ? (
          <div className="cloud-empty cloud-empty-compact">
            <p>No sales in this date range. Choose a different period above.</p>
          </div>
        ) : (
          <div className="cloud-table-wrap">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th className="is-numeric">Revenue</th>
                  <th className="is-numeric">Cost</th>
                  <th className="is-numeric">Sale expenses</th>
                  <th className="is-numeric">Net profit</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{formatDate(sale.sale_date)}</td>
                    <td>{sale.customer_name || "Walk-in"}</td>
                    <td>{paymentMethodLabel(sale.payment_method)}</td>
                    <td className="is-numeric">{formatNaira(sale.total_revenue)}</td>
                    <td className="is-numeric">{formatNaira(sale.total_cost)}</td>
                    <td className="is-numeric">{formatNaira(sale.additional_expenses)}</td>
                    <td className={`is-numeric ${toNumber(sale.net_profit) < 0 ? "is-negative" : "is-positive"}`}>
                      {formatNaira(sale.net_profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
