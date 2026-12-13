"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSale, deleteSale } from "@/app/actions/sales";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  paymentMethodLabel,
  statusLabel,
  todayInputValue,
} from "@/lib/cloud";
import {
  ArrowRightIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  TrashIcon,
  CheckIcon,
} from "@/components/Icons";
import {
  BoxIcon,
  ReportIcon,
} from "@/components/cloud/CloudIcons";

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "transfer", label: "Bank transfer" },
  { value: "pos", label: "POS" },
  { value: "credit", label: "Credit" },
  { value: "other", label: "Other" },
];

function newLine() {
  return {
    key: `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    productId: "",
    quantity: "1",
    unitPrice: "",
  };
}

function itemCount(sale) {
  if (Array.isArray(sale.sale_items)) {
    if (sale.sale_items[0]?.count !== undefined) {
      return Number(sale.sale_items[0].count) || 0;
    }
    return sale.sale_items.length;
  }
  return 0;
}

export default function SalesManager({ sales, products, canManage }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [lines, setLines] = useState([
    { key: "line-initial", productId: "", quantity: "1", unitPrice: "" },
  ]);
  const [additionalExpenses, setAdditionalExpenses] = useState("0");
  const [notice, setNotice] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const inStockProducts = products.filter(
    (product) => Number(product.stock_quantity) > 0,
  );

  const totals = lines.reduce(
    (result, line) => {
      const product = productMap.get(line.productId);
      const quantity = toNumber(line.quantity);
      const price = toNumber(line.unitPrice);
      const cost = quantity * toNumber(product?.buying_price);
      return {
        revenue: result.revenue + quantity * price,
        cost: result.cost + cost,
      };
    },
    { revenue: 0, cost: 0 },
  );

  const estimatedProfit =
    totals.revenue - totals.cost - toNumber(additionalExpenses);

  const filteredSales = useMemo(() => {
    const search = query.trim().toLowerCase();
    return sales.filter((sale) => {
      if (statusFilter !== "all" && sale.status !== statusFilter) return false;
      if (!search) return true;
      return [sale.customer_name, sale.reference, sale.payment_method, sale.notes]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(search));
    });
  }, [sales, query, statusFilter]);

  function updateLine(key, patch) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  function chooseProduct(key, productId) {
    const product = productMap.get(productId);
    updateLine(key, {
      productId,
      unitPrice: product ? String(product.selling_price ?? "") : "",
    });
  }

  function removeLine(key) {
    setLines((current) => {
      if (current.length === 1) return current;
      return current.filter((line) => line.key !== key);
    });
  }

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);

    const formData = new FormData(event.currentTarget);
    const payloadItems = lines
      .filter((line) => line.productId)
      .map((line) => ({
        product_id: line.productId,
        quantity: toNumber(line.quantity),
        unit_price: toNumber(line.unitPrice),
      }));

    if (payloadItems.length === 0) {
      setNotice({ type: "error", message: "Choose at least one product for this sale." });
      return;
    }

    if (payloadItems.some((item) => item.quantity <= 0)) {
      setNotice({ type: "error", message: "Each sale quantity must be greater than zero." });
      return;
    }

    const payload = {
      customer_name: String(formData.get("customer_name") || "").trim(),
      sale_date: String(formData.get("sale_date") || todayInputValue()),
      payment_method: String(formData.get("payment_method") || "cash"),
      additional_expenses: toNumber(formData.get("additional_expenses")),
      notes: String(formData.get("notes") || "").trim(),
      items: payloadItems,
    };

    startTransition(async () => {
      const result = await createSale(payload);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }

      formRef.current?.reset();
      setLines([newLine()]);
      setAdditionalExpenses("0");
      setNotice({
        type: "success",
        message: result.message || "Sale recorded. Stock and profit updated.",
      });
      router.refresh();
    });
  }

  function handleDelete(sale) {
    if (!canManage) return;
    const confirmed = window.confirm(
      `Delete this sale for ${sale.customer_name || "a walk-in customer"}? Stock will be restored and the sale will be removed.`,
    );
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteSale(sale.id);
      if (result?.error) {
        setNotice({ type: "error", message: result.error });
        return;
      }
      setNotice({ type: "success", message: result.message || "Sale deleted." });
      router.refresh();
    });
  }

  return (
    <div className="cloud-manager">
      <div className="cloud-section-head">
        <div>
          <span className="eyebrow"><ReceiptIcon /> Sales</span>
          <h1>Sales</h1>
          <p>
            Record what you sold. Stock is reduced, revenue is captured and
            profit is calculated automatically.
          </p>
        </div>
        <div className="cloud-head-actions">
          <Link href="/app/reports" className="btn btn-ghost">
            <ReportIcon /> Profit report
          </Link>
          <a href="#new-sale" className="btn btn-primary">
            <PlusIcon /> New sale
          </a>
        </div>
      </div>

      {notice ? (
        <p
          className={`cloud-alert cloud-alert-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          {notice.message}
        </p>
      ) : null}

      {products.length === 0 ? (
        <section className="cloud-panel cloud-start-panel">
          <div className="cloud-start-icon"><BoxIcon /></div>
          <div>
            <h2>Add a product before recording sales</h2>
            <p>
              Sales use your product catalogue so the app can update stock and
              calculate cost of goods automatically.
            </p>
          </div>
          <Link href="/app/products#new-product" className="btn btn-primary">
            Add a product <ArrowRightIcon />
          </Link>
        </section>
      ) : null}

      <section className="cloud-panel" id="new-sale">
        <form ref={formRef} className="cloud-form" onSubmit={handleSubmit}>
          <div className="cloud-form-head">
            <div>
              <h2>Record a sale</h2>
              <p>
                Choose products, enter quantities and prices, then save. Prices
                are prefilled from your product catalogue.
              </p>
            </div>
            <span className="cloud-form-total">
              Sale total <strong>{formatNaira(totals.revenue)}</strong>
            </span>
          </div>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="sale-customer">Customer name (optional)</label>
              <input
                id="sale-customer"
                name="customer_name"
                className="input"
                type="text"
                maxLength={120}
                placeholder="Walk-in customer"
              />
            </div>
            <div className="field">
              <label htmlFor="sale-date">Sale date <span className="required-mark">*</span></label>
              <input
                id="sale-date"
                name="sale_date"
                className="input"
                type="date"
                defaultValue={todayInputValue()}
                required
              />
            </div>
          </div>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="sale-payment">Payment method</label>
              <select
                id="sale-payment"
                name="payment_method"
                className="input"
                defaultValue="cash"
              >
                {paymentMethods.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="sale-expenses">Additional sale expenses (₦)</label>
              <input
                id="sale-expenses"
                name="additional_expenses"
                className="input"
                type="number"
                min="0"
                step="0.01"
                value={additionalExpenses}
                onChange={(event) => setAdditionalExpenses(event.target.value)}
                placeholder="0.00"
              />
              <small className="field-help">
                Transport, packaging or other costs for this sale only.
              </small>
            </div>
          </div>

          <div className="cloud-line-items">
            <div className="cloud-line-head">
              <strong>Items</strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setLines((current) => [...current, newLine()])}
                disabled={products.length === 0}
              >
                <PlusIcon /> Add item
              </button>
            </div>

            {lines.map((line, index) => {
              const product = productMap.get(line.productId);
              const quantity = toNumber(line.quantity);
              const price = toNumber(line.unitPrice);
              const stock = Number(product?.stock_quantity || 0);
              const overStock = product && quantity > stock;
              return (
                <div className="cloud-line" key={line.key}>
                  <div className="field cloud-line-product">
                    <label htmlFor={`sale-product-${line.key}`}>Product</label>
                    <select
                      id={`sale-product-${line.key}`}
                      className="input"
                      value={line.productId}
                      onChange={(event) =>
                        chooseProduct(line.key, event.target.value)
                      }
                      required
                    >
                      <option value="">Choose a product</option>
                      {products.map((option) => (
                        <option
                          key={option.id}
                          value={option.id}
                          disabled={Number(option.stock_quantity) <= 0}
                        >
                          {option.name} — {Number(option.stock_quantity)} {option.unit} in stock
                        </option>
                      ))}
                    </select>
                    {product ? (
                      <small className={overStock ? "field-help is-warning-text" : "field-help"}>
                        {overStock
                          ? `Only ${stock} ${product.unit} available`
                          : `${stock} ${product.unit} available`}
                      </small>
                    ) : null}
                  </div>

                  <div className="field">
                    <label htmlFor={`sale-qty-${line.key}`}>Qty</label>
                    <input
                      id={`sale-qty-${line.key}`}
                      className="input"
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={line.quantity}
                      onChange={(event) =>
                        updateLine(line.key, { quantity: event.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor={`sale-price-${line.key}`}>Unit price (₦)</label>
                    <input
                      id={`sale-price-${line.key}`}
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.unitPrice}
                      onChange={(event) =>
                        updateLine(line.key, { unitPrice: event.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="cloud-line-total">
                    <span>Line total</span>
                    <strong>{formatNaira(quantity * price)}</strong>
                  </div>

                  <button
                    type="button"
                    className="cloud-icon-action"
                    onClick={() => removeLine(line.key)}
                    disabled={lines.length === 1}
                    aria-label={`Remove item ${index + 1}`}
                    title="Remove item"
                  >
                    <TrashIcon />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="field">
            <label htmlFor="sale-notes">Notes (optional)</label>
            <input
              id="sale-notes"
              name="notes"
              className="input"
              type="text"
              maxLength={500}
              placeholder="e.g. Delivered to customer on Friday"
            />
          </div>

          <div className="cloud-sale-summary">
            <div>
              <span>Items total</span>
              <strong>{formatNaira(totals.revenue)}</strong>
            </div>
            <div>
              <span>Estimated cost of goods</span>
              <strong>{formatNaira(totals.cost)}</strong>
            </div>
            <div>
              <span>Estimated profit</span>
              <strong className={estimatedProfit < 0 ? "is-negative" : "is-positive"}>
                {formatNaira(estimatedProfit)}
              </strong>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending || products.length === 0 || inStockProducts.length === 0}
          >
            {pending ? "Recording sale…" : "Save sale"}
            {!pending ? <CheckIcon /> : null}
          </button>

          {inStockProducts.length === 0 && products.length > 0 ? (
            <p className="cloud-note">
              All products are currently out of stock. Record a purchase first to
              add stock.
            </p>
          ) : null}
        </form>
      </section>

      <section className="cloud-panel cloud-list-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Sales history</h2>
            <p>{filteredSales.length} of {sales.length} recent sales shown</p>
          </div>
        </div>

        <div className="cloud-list-toolbar">
          <div className="cloud-search">
            <SearchIcon />
            <input
              type="search"
              className="input"
              placeholder="Search customer or notes"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search sales"
            />
          </div>
          <select
            className="input cloud-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter sales by status"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="refunded">Refunded</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {filteredSales.length === 0 ? (
          <div className="cloud-empty">
            <span className="cloud-empty-icon"><ReceiptIcon /></span>
            <h2>No sales to show</h2>
            <p>
              {sales.length === 0
                ? "Your first sale will appear here with its profit and stock movement."
                : "No sales match this search or status."}
            </p>
          </div>
        ) : (
          <div className="cloud-table-wrap">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th className="is-numeric">Items</th>
                  <th>Payment</th>
                  <th className="is-numeric">Revenue</th>
                  <th className="is-numeric">Profit</th>
                  <th>Status</th>
                  <th className="is-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{formatDate(sale.sale_date)}</td>
                    <td>
                      <div className="cloud-table-main">
                        <strong>{sale.customer_name || "Walk-in"}</strong>
                        {sale.notes ? <small>{sale.notes}</small> : null}
                      </div>
                    </td>
                    <td className="is-numeric">{itemCount(sale)}</td>
                    <td>{paymentMethodLabel(sale.payment_method)}</td>
                    <td className="is-numeric">{formatNaira(sale.total_revenue)}</td>
                    <td className={`is-numeric ${toNumber(sale.net_profit) < 0 ? "is-negative" : "is-positive"}`}>
                      {formatNaira(sale.net_profit)}
                    </td>
                    <td>
                      <span className={`cloud-badge cloud-badge-${sale.status}`}>
                        {statusLabel(sale.status)}
                      </span>
                    </td>
                    <td className="is-actions">
                      <div className="cloud-row-actions">
                        <Link
                          href={`/app/sales/${sale.id}`}
                          className="cloud-text-link"
                        >
                          View
                        </Link>
                        {canManage ? (
                          <button
                            type="button"
                            className="cloud-icon-action"
                            title="Delete sale"
                            aria-label="Delete sale"
                            onClick={() => handleDelete(sale)}
                            disabled={pending}
                          >
                            <TrashIcon />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="cloud-table-note">
          Showing the latest 100 sales. Use Reports for date-filtered totals.
        </p>
      </section>
    </div>
  );
}
