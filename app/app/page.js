import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  formatQuantity,
  getMonthRange,
  lastNDays,
  sumBy,
} from "@/lib/cloud";
import {
  AlertIcon,
  ArrowRightIcon,
  ChartIcon,
  PlusIcon,
  ReceiptIcon,
  TrendDownIcon,
  TrendUpIcon,
  WalletIcon,
} from "@/components/Icons";
import {
  BoxIcon,
  ReportIcon,
  TruckIcon,
} from "@/components/cloud/CloudIcons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Business overview",
  description: "See your sales, stock, expenses and profit at a glance.",
};

export default async function BusinessOverviewPage() {
  const { supabase, business, profile } = await requireBusiness();
  const month = getMonthRange();
  const days = lastNDays(7);
  const weekStart = days[0].date;

  const [
    salesResult,
    expensesResult,
    productsResult,
    purchasesResult,
    recentSalesResult,
    recentExpensesResult,
  ] = await Promise.all([
    supabase
      .from("sales")
      .select(
        "id,customer_name,sale_date,total_revenue,total_cost,additional_expenses,net_profit,status,payment_method",
      )
      .eq("business_id", business.id)
      .eq("status", "completed")
      .gte("sale_date", month.start)
      .lte("sale_date", month.end),
    supabase
      .from("expenses")
      .select("id,category,description,amount,expense_date")
      .eq("business_id", business.id)
      .gte("expense_date", month.start)
      .lte("expense_date", month.end),
    supabase
      .from("products")
      .select(
        "id,name,unit,selling_price,buying_price,stock_quantity,reorder_level,is_active",
      )
      .eq("business_id", business.id)
      .order("name", { ascending: true }),
    supabase
      .from("purchases")
      .select("id,total_cost,purchase_date,status")
      .eq("business_id", business.id)
      .gte("purchase_date", month.start)
      .lte("purchase_date", month.end),
    supabase
      .from("sales")
      .select("id,customer_name,sale_date,total_revenue,net_profit,status")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("expenses")
      .select("id,description,category,amount,expense_date")
      .eq("business_id", business.id)
      .order("expense_date", { ascending: false })
      .limit(5),
  ]);

  const firstError = [
    salesResult.error,
    expensesResult.error,
    productsResult.error,
    purchasesResult.error,
    recentSalesResult.error,
    recentExpensesResult.error,
  ].find(Boolean);

  const sales = salesResult.data || [];
  const expenses = expensesResult.data || [];
  const products = productsResult.data || [];
  const purchases = purchasesResult.data || [];
  const recentSales = recentSalesResult.data || [];
  const recentExpenses = recentExpensesResult.data || [];

  const activeProducts = products.filter((product) => product.is_active);
  const revenue = sumBy(sales, (sale) => sale.total_revenue);
  const costOfGoods = sumBy(sales, (sale) => sale.total_cost);
  const saleExpenses = sumBy(sales, (sale) => sale.additional_expenses);
  const operatingExpenses = sumBy(expenses, (expense) => expense.amount);
  const grossProfit = revenue - costOfGoods;
  const netProfit = grossProfit - saleExpenses - operatingExpenses;
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const stockValue = sumBy(
    activeProducts,
    (product) =>
      toNumber(product.stock_quantity) * toNumber(product.buying_price),
  );
  const retailValue = sumBy(
    activeProducts,
    (product) =>
      toNumber(product.stock_quantity) * toNumber(product.selling_price),
  );
  const purchaseTotal = sumBy(purchases, (purchase) => purchase.total_cost);
  const salesCount = sales.length;
  const expenseCount = expenses.length;

  const lowStock = activeProducts
    .filter(
      (product) =>
        toNumber(product.stock_quantity) <= toNumber(product.reorder_level),
    )
    .sort(
      (a, b) =>
        toNumber(a.stock_quantity) / Math.max(toNumber(a.reorder_level), 1) -
        toNumber(b.stock_quantity) / Math.max(toNumber(b.reorder_level), 1),
    )
    .slice(0, 6);

  const outOfStockCount = activeProducts.filter(
    (product) => toNumber(product.stock_quantity) <= 0,
  ).length;

  const chart = days.map((day) => ({
    ...day,
    revenue: sumBy(
      sales.filter((sale) => sale.sale_date === day.date),
      (sale) => sale.total_revenue,
    ),
    count: sales.filter((sale) => sale.sale_date === day.date).length,
  }));
  const chartMax = Math.max(...chart.map((day) => day.revenue), 1);
  const weekRevenue = sumBy(
    chart.filter((day) => day.date >= weekStart),
    (day) => day.revenue,
  );

  const displayName =
    profile?.full_name?.split(/\s+/)[0] || "there";

  return (
    <div className="cloud-dashboard">
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">
            <ChartIcon />
            {month.label}
          </span>
          <h1>Hello, {displayName}.</h1>
          <p>
            Here is how {business.name} is doing this month. All amounts are in
            Naira.
          </p>
        </div>
        <div className="dashboard-actions">
          <Link href="/app/sales#new-sale" className="btn btn-primary">
            <PlusIcon /> Record sale
          </Link>
          <Link href="/app/products#new-product" className="btn btn-ghost">
            <BoxIcon /> Add product
          </Link>
        </div>
      </div>

      {firstError ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Some figures could not be loaded: {firstError.message}
        </p>
      ) : null}

      <div className="dashboard-stats cloud-stats">
        <article className="dashboard-stat">
          <span className="dashboard-stat-icon">
            <TrendUpIcon />
          </span>
          <span>Revenue</span>
          <strong>{formatNaira(revenue)}</strong>
          <small>{salesCount} sale{salesCount === 1 ? "" : "s"} this month</small>
        </article>

        <article className="dashboard-stat">
          <span className="dashboard-stat-icon">
            <ChartIcon />
          </span>
          <span>Gross profit</span>
          <strong>{formatNaira(grossProfit)}</strong>
          <small>{margin.toFixed(1)}% gross margin</small>
        </article>

        <article
          className={`dashboard-stat ${netProfit < 0 ? "is-negative" : ""}`}
        >
          <span className="dashboard-stat-icon">
            {netProfit < 0 ? <TrendDownIcon /> : <TrendUpIcon />}
          </span>
          <span>Net profit</span>
          <strong>{formatNaira(netProfit)}</strong>
          <small>After expenses and sale costs</small>
        </article>

        <article className="dashboard-stat">
          <span className="dashboard-stat-icon">
            <WalletIcon />
          </span>
          <span>Expenses</span>
          <strong>{formatNaira(operatingExpenses + saleExpenses)}</strong>
          <small>{expenseCount} business expense{expenseCount === 1 ? "" : "s"}</small>
        </article>
      </div>

      <div className="cloud-mini-stats">
        <div>
          <span>Stock value (cost)</span>
          <strong>{formatNaira(stockValue)}</strong>
          <small>{formatQuantity(activeProducts.length)} active products</small>
        </div>
        <div>
          <span>Stock value (retail)</span>
          <strong>{formatNaira(retailValue)}</strong>
          <small>Potential sales value</small>
        </div>
        <div className={outOfStockCount > 0 ? "is-warning" : ""}>
          <span>Low stock</span>
          <strong>{formatQuantity(lowStock.length)}</strong>
          <small>
            {outOfStockCount > 0
              ? `${outOfStockCount} product${outOfStockCount === 1 ? "" : "s"} out of stock`
              : "Everything above reorder level"}
          </small>
        </div>
        <div>
          <span>Purchases this month</span>
          <strong>{formatNaira(purchaseTotal)}</strong>
          <small>{purchases.length} purchase{purchases.length === 1 ? "" : "s"}</small>
        </div>
      </div>

      {activeProducts.length === 0 ? (
        <section className="cloud-panel cloud-start-panel">
          <div className="cloud-start-icon"><BoxIcon /></div>
          <div>
            <h2>Start with your first product</h2>
            <p>
              Add the products you sell, then record purchases to build stock and
              sales to calculate profit automatically.
            </p>
          </div>
          <Link href="/app/products#new-product" className="btn btn-primary">
            Add a product <ArrowRightIcon />
          </Link>
        </section>
      ) : null}

      <div className="cloud-dashboard-grid">
        <section className="cloud-panel cloud-chart-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Last 7 days</h2>
              <p>{formatNaira(weekRevenue)} in revenue across the week</p>
            </div>
            <Link href="/app/reports" className="cloud-text-link">
              Full report <ArrowRightIcon />
            </Link>
          </div>

          <div className="cloud-chart" role="img" aria-label="Revenue for the last seven days">
            <div className="cloud-chart-bars">
              {chart.map((day) => {
                const height = Math.max((day.revenue / chartMax) * 100, 4);
                return (
                  <div className="cloud-chart-column" key={day.date}>
                    <div className="cloud-chart-track">
                      <span
                        className="cloud-chart-bar"
                        style={{ height: `${height}%` }}
                        title={`${day.fullLabel}: ${formatNaira(day.revenue)}`}
                      />
                    </div>
                    <small>{day.label}</small>
                    <span className="cloud-chart-value">
                      {day.revenue > 0 ? formatNaira(day.revenue) : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Low stock</h2>
              <p>Products at or below their reorder level</p>
            </div>
            <Link href="/app/products" className="cloud-text-link">
              Products <ArrowRightIcon />
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <span className="cloud-empty-icon"><AlertIcon /></span>
              <p>No low-stock products right now.</p>
            </div>
          ) : (
            <ul className="cloud-stock-list">
              {lowStock.map((product) => {
                const stock = toNumber(product.stock_quantity);
                return (
                  <li key={product.id}>
                    <div>
                      <strong>{product.name}</strong>
                      <small>
                        {formatQuantity(stock)} {product.unit} left · reorder at{" "}
                        {formatQuantity(product.reorder_level)}
                      </small>
                    </div>
                    <span className={stock <= 0 ? "stock-pill is-out" : "stock-pill"}>
                      {stock <= 0 ? "Out" : "Low"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Recent sales</h2>
              <p>Your latest recorded sales</p>
            </div>
            <Link href="/app/sales" className="cloud-text-link">
              All sales <ArrowRightIcon />
            </Link>
          </div>

          {recentSales.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <span className="cloud-empty-icon"><ReceiptIcon /></span>
              <p>No sales yet. Record your first sale to see it here.</p>
              <Link href="/app/sales#new-sale" className="btn btn-ghost btn-sm">
                Record sale
              </Link>
            </div>
          ) : (
            <div className="cloud-table-wrap">
              <table className="cloud-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Customer</th>
                    <th className="is-numeric">Revenue</th>
                    <th className="is-numeric">Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{formatDate(sale.sale_date)}</td>
                      <td>{sale.customer_name || "Walk-in"}</td>
                      <td className="is-numeric">{formatNaira(sale.total_revenue)}</td>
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

        <section className="cloud-panel">
          <div className="cloud-panel-head">
            <div>
              <h2>Recent expenses</h2>
              <p>Latest business costs</p>
            </div>
            <Link href="/app/expenses" className="cloud-text-link">
              All expenses <ArrowRightIcon />
            </Link>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="cloud-empty cloud-empty-compact">
              <span className="cloud-empty-icon"><WalletIcon /></span>
              <p>No expenses recorded yet.</p>
              <Link href="/app/expenses#new-expense" className="btn btn-ghost btn-sm">
                Add expense
              </Link>
            </div>
          ) : (
            <ul className="cloud-activity-list">
              {recentExpenses.map((expense) => (
                <li key={expense.id}>
                  <span className="cloud-activity-icon"><WalletIcon /></span>
                  <div>
                    <strong>{expense.description}</strong>
                    <small>
                      {expense.category} · {formatDate(expense.expense_date)}
                    </small>
                  </div>
                  <span className="cloud-amount">{formatNaira(expense.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="cloud-quick-links">
        <Link href="/app/purchases#new-purchase" className="cloud-quick-link">
          <span><TruckIcon /></span>
          <div>
            <strong>Record a purchase</strong>
            <small>Add stock and update buying prices</small>
          </div>
          <ArrowRightIcon />
        </Link>
        <Link href="/app/reports" className="cloud-quick-link">
          <span><ReportIcon /></span>
          <div>
            <strong>View profit report</strong>
            <small>Filter by date, print or export</small>
          </div>
          <ArrowRightIcon />
        </Link>
        <Link href="/app/expenses#new-expense" className="cloud-quick-link">
          <span><WalletIcon /></span>
          <div>
            <strong>Add an expense</strong>
            <small>Rent, transport, salaries and more</small>
          </div>
          <ArrowRightIcon />
        </Link>
      </div>

      <p className="cloud-footnote">
        Payment methods and sale details are visible in the{" "}
        <Link href="/app/sales">sales list</Link>. Sale profit is calculated
        automatically from selling price, stock cost and sale expenses.
      </p>
    </div>
  );
}
